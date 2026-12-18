import { useState, useMemo, useCallback, useDeferredValue, useEffect } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useBuilding } from '../../../../../context/BuildingContext';
import { saveLocalFloorsPersistence } from '../../../../../context/building/buildingSync';
import { removeTenantFromFloors } from '../../../../../context/building/floorOperations';
import { useMaintenance } from '../../../../../context/MaintenanceContext';
import { bookingApi } from '../../../../../services/api/bookingApi';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  EnrichedTenant,
  TenantFilter,
  exportTenantAadhaar,
  isTenantRecordBlocked,
  isTenantRecordVacated,
  resolveAadhaarBackUri,
  resolveAadhaarFrontUri,
  resolveAadhaarNumber,
  resolveAadhaarUri,
} from './aadhaarDownloadUtils';

export interface TenantStatsSummary {
  total: number;
  active: number;
  vacated: number;
  blocked: number;
  withAadhaar: number;
}

const FILTER_PREDICATES: Record<TenantFilter, (item: EnrichedTenant) => boolean> = {
  all: () => true,
  active: (item) => !isTenantRecordVacated(item) && !isTenantRecordBlocked(item),
  vacated: (item) => isTenantRecordVacated(item),
  blocked: (item) => !isTenantRecordVacated(item) && isTenantRecordBlocked(item),
  aadhaar: (item) =>
    Boolean(
      resolveAadhaarNumber(item) ||
        resolveAadhaarFrontUri(item) ||
        resolveAadhaarBackUri(item)
    ),
};

const normalizePhoneLast10 = (phone?: string): string => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const todayDateStr = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
};

const currentTimeStr = (): string =>
  new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

export function useOwnerTenantDetails() {
  const { t } = useLanguage();
  const { maintenanceMode } = useMaintenance();
  const isReadOnly = maintenanceMode === 'READ_ONLY';
  const { property, floors, setFloors, allTenants, refreshBuildingData } = useBuilding();

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [activeFilter, setActiveFilter] = useState<TenantFilter>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [remoteTenants, setRemoteTenants] = useState<EnrichedTenant[]>([]);
  const [localVacatedTenants, setLocalVacatedTenants] = useState<EnrichedTenant[]>([]);

  // Aadhaar Front & Back modal state
  const [selectedTenant, setSelectedTenant] = useState<EnrichedTenant | null>(null);
  const [editAadhaarNumber, setEditAadhaarNumber] = useState('');
  const [editAadhaarFrontUri, setEditAadhaarFrontUri] = useState('');
  const [editAadhaarBackUri, setEditAadhaarBackUri] = useState('');
  const [savingAadhaar, setSavingAadhaar] = useState(false);

  // Payment History modal state
  const [paymentHistoryTenant, setPaymentHistoryTenant] = useState<EnrichedTenant | null>(null);

  // Vacate Date & Time modal state
  const [vacateTenant, setVacateTenant] = useState<EnrichedTenant | null>(null);
  const [editVacatedDate, setEditVacatedDate] = useState('');
  const [editVacatedTime, setEditVacatedTime] = useState('');
  const [savingVacate, setSavingVacate] = useState(false);

  const propertyId = property?.id ? String(property.id) : '';
  const propertySecurityDeposit = property?.securityDeposit ? Number(property.securityDeposit) : 0;

  const fetchEnrichedTenantDetails = useCallback(async () => {
    try {
      const rawLocalVac = await AsyncStorage.getItem('@vacated_tenants_history');
      if (rawLocalVac) {
        const parsed = JSON.parse(rawLocalVac);
        if (Array.isArray(parsed)) {
          setLocalVacatedTenants(parsed);
        }
      }
    } catch {
      // ignore storage read errors
    }

    try {
      const res = await bookingApi.getOwnerTenantDetails({
        propertyCode: propertyId || undefined,
      });
      const payload = res?.data?.data ?? res?.data;
      if (Array.isArray(payload?.tenants)) {
        setRemoteTenants(payload.tenants);
      }
    } catch {
      // keep local data when offline or unavailable
    }
  }, [propertyId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rawLocalVac = await AsyncStorage.getItem('@vacated_tenants_history');
        if (active && rawLocalVac) {
          const parsed = JSON.parse(rawLocalVac);
          if (Array.isArray(parsed)) {
            setLocalVacatedTenants(parsed);
          }
        }
      } catch {
        // ignore storage read errors
      }
      try {
        const res = await bookingApi.getOwnerTenantDetails({
          propertyCode: propertyId || undefined,
        });
        const payload = res?.data?.data ?? res?.data;
        if (active && Array.isArray(payload?.tenants)) {
          setRemoteTenants(payload.tenants);
        }
      } catch {
        // keep local data when offline or unavailable
      }
    })();
    return () => {
      active = false;
    };
  }, [propertyId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshBuildingData(), fetchEnrichedTenantDetails()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshBuildingData, fetchEnrichedTenantDetails]);

  // Merge active building tenants + remote enriched tenants (active & vacated) + local vacated history
  const combinedTenants = useMemo<EnrichedTenant[]>(() => {
    const roomMetaMap = new Map<string, { roomAcType: string; isAc: boolean; sharing: string }>();
    for (const fl of floors) {
      for (const rm of fl.rooms || []) {
        const isAc = Boolean(
          rm.isAc === true ||
            String(rm.acType || '').trim().toUpperCase() === 'AC'
        );
        const meta = {
          roomAcType: isAc ? 'AC' : 'Non-AC',
          isAc,
          sharing: rm.sharing || (rm.beds ? `${rm.beds} Sharing` : '1 Sharing'),
        };
        const rToken = String(rm.roomNo || rm.label || '').trim().toLowerCase();
        if (rToken) {
          roomMetaMap.set(`${fl.floorNo}_${rToken}`, meta);
          roomMetaMap.set(rToken, meta);
        }
      }
    }

    const resolveRoomMeta = (ten: Partial<EnrichedTenant>) => {
      const rToken = String(ten.roomLabel || ten.roomno || '').trim().toLowerCase();
      return (
        (ten.floor !== undefined && rToken ? roomMetaMap.get(`${ten.floor}_${rToken}`) : undefined) ||
        (rToken ? roomMetaMap.get(rToken) : undefined)
      );
    };

    const remoteByPhone = new Map<string, EnrichedTenant>();
    const remoteById = new Map<string, EnrichedTenant>();

    for (const rt of remoteTenants) {
      if (rt.id) remoteById.set(String(rt.id), rt);
      const p = normalizePhoneLast10(rt.phone);
      if (p) {
        const prev = remoteByPhone.get(p);
        if (!prev || (!rt.isVacated && prev.isVacated)) {
          remoteByPhone.set(p, rt);
        }
      }
    }

    const merged: EnrichedTenant[] = [];
    const includedPhones = new Set<string>();
    const includedIds = new Set<string>();

    // 1. Active building tenants enriched with remote documents/payments/scheduled vacate
    for (const bt of allTenants) {
      const p = normalizePhoneLast10(bt.phone);
      const remoteMatch =
        remoteById.get(String(bt.id)) ||
        (p ? remoteByPhone.get(p) : undefined);

      const frontImg =
        resolveAadhaarFrontUri(bt) ||
        (remoteMatch ? resolveAadhaarFrontUri(remoteMatch) : '');
      const backImg =
        resolveAadhaarBackUri(bt) ||
        (remoteMatch ? resolveAadhaarBackUri(remoteMatch) : '');
      const aadhaarNum =
        resolveAadhaarNumber(bt) ||
        (remoteMatch ? resolveAadhaarNumber(remoteMatch) : '');
      const roomMeta = resolveRoomMeta(bt);
      const rawAc = bt.roomAcType || remoteMatch?.roomAcType || roomMeta?.roomAcType || 'Non-AC';
      const isAc = rawAc.trim().toUpperCase() === 'AC' || Boolean(bt.isAc ?? remoteMatch?.isAc ?? roomMeta?.isAc);

      const enriched: EnrichedTenant = {
        ...remoteMatch,
        ...bt,
        checkInTime: bt.checkInTime || remoteMatch?.checkInTime || '',
        roomAcType: isAc ? 'AC' : 'Non-AC',
        isAc,
        sharing: bt.sharing || remoteMatch?.sharing || roomMeta?.sharing || '1 Sharing',
        aadharId: aadhaarNum || bt.aadharId,
        aadhaarFrontImage: frontImg,
        aadhaarBackImage: backImg,
        idUri: frontImg || backImg || bt.idUri,
        vacatedDate: (bt as EnrichedTenant).vacatedDate || remoteMatch?.vacatedDate || '',
        vacatedTime: (bt as EnrichedTenant).vacatedTime || remoteMatch?.vacatedTime || '',
        paymentHistory: remoteMatch?.paymentHistory || (bt as EnrichedTenant).paymentHistory || [],
        totalPaid: remoteMatch?.totalPaid ?? (bt as EnrichedTenant).totalPaid ?? 0,
        totalRefunded: remoteMatch?.totalRefunded ?? (bt as EnrichedTenant).totalRefunded ?? 0,
        paymentCount: remoteMatch?.paymentCount ?? (bt as EnrichedTenant).paymentCount,
        successfulPaymentCount:
          remoteMatch?.successfulPaymentCount ?? (bt as EnrichedTenant).successfulPaymentCount,
        securityDeposit: remoteMatch?.securityDeposit ?? propertySecurityDeposit,
        securityDepositPaid: remoteMatch?.securityDepositPaid ?? 0,
        propertyName: remoteMatch?.propertyName || (bt as EnrichedTenant).propertyName || '',
        joiningRequestId: (bt as EnrichedTenant).joiningRequestId || remoteMatch?.joiningRequestId || '',
        isVacated: false,
      };
      merged.push(enriched);
      includedIds.add(String(enriched.id));
      if (p) includedPhones.add(p);
    }

    // 2. Vacated or remote-only tenants not already in active list
    for (const rt of remoteTenants) {
      const p = normalizePhoneLast10(rt.phone);
      const alreadyActive =
        includedIds.has(String(rt.id)) ||
        (!rt.isVacated && p && includedPhones.has(p));
      if (alreadyActive) continue;
      if (rt.isVacated && p && includedPhones.has(p) && !rt.vacatedDate) continue;

      const roomMeta = resolveRoomMeta(rt);
      const rawAc = rt.roomAcType || roomMeta?.roomAcType || 'Non-AC';
      const isAc = rawAc.trim().toUpperCase() === 'AC' || Boolean(rt.isAc ?? roomMeta?.isAc);
      merged.push({
        ...rt,
        roomAcType: isAc ? 'AC' : 'Non-AC',
        isAc,
        sharing: rt.sharing || roomMeta?.sharing || '1 Sharing',
      });
      includedIds.add(String(rt.id));
      if (p) includedPhones.add(p);
    }

    // 3. Offline/manual vacated snapshots from AsyncStorage not already in remote vacated records
    for (const lv of localVacatedTenants) {
      const p = normalizePhoneLast10(lv.phone);
      const alreadyPresent = merged.some(
        (m) =>
          isTenantRecordVacated(m) &&
          ((p && normalizePhoneLast10(m.phone) === p) ||
            String(m.name || '').trim().toLowerCase() === String(lv.name || '').trim().toLowerCase())
      );
      if (alreadyPresent) continue;
      const roomMeta = resolveRoomMeta(lv);
      const rawAc = lv.roomAcType || roomMeta?.roomAcType || 'Non-AC';
      const isAc = rawAc.trim().toUpperCase() === 'AC' || Boolean(lv.isAc ?? roomMeta?.isAc);
      merged.push({
        ...lv,
        floorLabel: lv.floorLabel || `Floor ${lv.floor || 1}`,
        roomLabel: lv.roomLabel || String(lv.roomno || '-'),
        roomAcType: isAc ? 'AC' : 'Non-AC',
        isAc,
        sharing: lv.sharing || roomMeta?.sharing || '1 Sharing',
        status: 'Vacated',
        isVacated: true,
      });
    }

    return merged;
  }, [allTenants, floors, remoteTenants, localVacatedTenants, propertySecurityDeposit]);

  // Single-pass metrics computation
  const stats = useMemo<TenantStatsSummary>(() => {
    const summary: TenantStatsSummary = {
      total: combinedTenants.length,
      active: 0,
      vacated: 0,
      blocked: 0,
      withAadhaar: 0,
    };

    for (const tenant of combinedTenants) {
      if (isTenantRecordVacated(tenant)) summary.vacated += 1;
      else if (isTenantRecordBlocked(tenant)) summary.blocked += 1;
      else summary.active += 1;

      if (
        resolveAadhaarNumber(tenant) ||
        resolveAadhaarFrontUri(tenant) ||
        resolveAadhaarBackUri(tenant) ||
        resolveAadhaarUri(tenant)
      ) {
        summary.withAadhaar += 1;
      }
    }
    return summary;
  }, [combinedTenants]);

  const filteredTenants = useMemo(() => {
    const query = deferredQuery.trim().toLowerCase();
    const predicate = FILTER_PREDICATES[activeFilter];

    return combinedTenants.filter((item) => {
      if (!predicate(item)) return false;
      if (!query) return true;

      const haystack = [
        item.name,
        item.phone,
        item.floorLabel,
        item.roomLabel,
        `bed ${item.bed}`,
        resolveAadhaarNumber(item),
        item.vacatedDate || '',
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [combinedTenants, deferredQuery, activeFilter]);

  const toggleRevealAadhaar = useCallback((tenantId: string) => {
    setRevealedIds((prev) => ({ ...prev, [tenantId]: !prev[tenantId] }));
  }, []);

  const openTenantModal = useCallback((tenant: EnrichedTenant) => {
    setSelectedTenant(tenant);
    setEditAadhaarNumber(resolveAadhaarNumber(tenant));
    setEditAadhaarFrontUri(resolveAadhaarFrontUri(tenant));
    setEditAadhaarBackUri(resolveAadhaarBackUri(tenant));
  }, []);

  const closeTenantModal = useCallback(() => setSelectedTenant(null), []);

  const openPaymentHistoryModal = useCallback((tenant: EnrichedTenant) => {
    setPaymentHistoryTenant(tenant);
  }, []);

  const closePaymentHistoryModal = useCallback(() => setPaymentHistoryTenant(null), []);

  const openVacateModal = useCallback((tenant: EnrichedTenant) => {
    setVacateTenant(tenant);
    setEditVacatedDate(tenant.vacatedDate || tenant.checkOut || todayDateStr());
    setEditVacatedTime(tenant.vacatedTime || currentTimeStr());
  }, []);

  const closeVacateModal = useCallback(() => setVacateTenant(null), []);

  const updateAadhaarDigits = useCallback((rawText: string) => {
    setEditAadhaarNumber(rawText.replace(/[^0-9]/g, '').slice(0, 12));
  }, []);

  const pickAadhaarPhoto = useCallback(
    async (side: 'front' | 'back') => {
      if (isReadOnly) {
        Alert.alert(t('maintenance_mode_title'), t('updates_disabled_maintenance'));
        return;
      }

      try {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (perm.status !== 'granted') {
          Alert.alert(t('permission_required'), t('allow_media_upload_aadhaar'));
          return;
        }

        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.85,
        });
        if (!res.canceled && res.assets?.[0]?.uri) {
          if (side === 'front') {
            setEditAadhaarFrontUri(res.assets[0].uri);
          } else {
            setEditAadhaarBackUri(res.assets[0].uri);
          }
        }
      } catch {
        Alert.alert(t('error'), t('unable_open_gallery_retry'));
      }
    },
    [isReadOnly, t]
  );

  const saveAadhaarDetails = useCallback(async () => {
    if (!selectedTenant) return;
    if (isReadOnly) {
      Alert.alert(t('maintenance_mode_title'), t('updates_disabled_maintenance'));
      return;
    }

    const cleanDigits = editAadhaarNumber.replace(/\D/g, '');
    if (cleanDigits.length > 0 && cleanDigits.length !== 12) {
      Alert.alert(t('invalid_aadhaar_number_title'), t('aadhaar_12_digits_err'));
      return;
    }
    if (!cleanDigits && !editAadhaarFrontUri.trim() && !editAadhaarBackUri.trim()) {
      Alert.alert(t('nothing_to_save'), t('enter_aadhaar_or_attach_msg'));
      return;
    }

    setSavingAadhaar(true);
    try {
      const updatedFloors = floors.map((floor) => ({
        ...floor,
        rooms: floor.rooms.map((room) => ({
          ...room,
          tenants: room.tenants.map((ten) =>
            ten.id === selectedTenant.id
              ? {
                  ...ten,
                  aadharId: cleanDigits || ten.aadharId,
                  idUri: editAadhaarFrontUri.trim() || editAadhaarBackUri.trim() || ten.idUri,
                  aadhaarFrontImage: editAadhaarFrontUri.trim() || ten.aadhaarFrontImage,
                  aadhaarBackImage: editAadhaarBackUri.trim() || ten.aadhaarBackImage,
                }
              : ten
          ),
        })),
      }));

      setFloors(updatedFloors);
      await saveLocalFloorsPersistence(updatedFloors);
      setSelectedTenant((prev) =>
        prev
          ? {
              ...prev,
              aadharId: cleanDigits || prev.aadharId,
              idUri: editAadhaarFrontUri.trim() || editAadhaarBackUri.trim() || prev.idUri,
              aadhaarFrontImage: editAadhaarFrontUri.trim() || prev.aadhaarFrontImage,
              aadhaarBackImage: editAadhaarBackUri.trim() || prev.aadhaarBackImage,
            }
          : null
      );
      Alert.alert(t('saved_title'), t('aadhaar_updated_for_tenant', { name: selectedTenant.name }));
    } catch {
      Alert.alert(t('error'), t('failed_save_aadhaar'));
    } finally {
      setSavingAadhaar(false);
    }
  }, [
    selectedTenant,
    isReadOnly,
    editAadhaarNumber,
    editAadhaarFrontUri,
    editAadhaarBackUri,
    floors,
    setFloors,
    t,
  ]);

  const saveVacateDetails = useCallback(async () => {
    if (!vacateTenant) return;
    if (isReadOnly) {
      Alert.alert(t('maintenance_mode_title'), t('updates_disabled_maintenance'));
      return;
    }
    const cleanDate = editVacatedDate.trim() || todayDateStr();
    const cleanTime = editVacatedTime.trim() || currentTimeStr();

    setSavingVacate(true);
    try {
      const wasActive = !isTenantRecordVacated(vacateTenant);
      try {
        await bookingApi.recordOwnerTenantVacate({
          phone: vacateTenant.phone || undefined,
          joiningRequestId: vacateTenant.joiningRequestId || undefined,
          propertyCode: propertyId || undefined,
          vacatedDate: cleanDate,
          vacatedTime: cleanTime,
          markVacated: true,
        });
      } catch {
        // continue with local persistence so owner update is never blocked offline
      }

      if (wasActive) {
        const updatedFloors = removeTenantFromFloors(floors, vacateTenant.id);
        setFloors(updatedFloors);
        await saveLocalFloorsPersistence(updatedFloors);
      }

      try {
        const rawVacated = await AsyncStorage.getItem('@vacated_tenants_history');
        const vacList: any[] = rawVacated ? JSON.parse(rawVacated) : [];
        const p = normalizePhoneLast10(vacateTenant.phone);
        const filtered = vacList.filter(
          (v) =>
            !(
              v.id === vacateTenant.id ||
              (p && normalizePhoneLast10(v.phone) === p)
            )
        );
        const updatedRecord = {
          ...vacateTenant,
          status: 'Vacated',
          isVacated: true,
          checkOut: cleanDate,
          vacatedDate: cleanDate,
          vacatedTime: cleanTime,
          vacatedAt: new Date().toISOString(),
        };
        filtered.unshift(updatedRecord);
        await AsyncStorage.setItem('@vacated_tenants_history', JSON.stringify(filtered.slice(0, 100)));
        setLocalVacatedTenants(filtered);
      } catch {
        // ignore storage error
      }

      setRemoteTenants((prev) =>
        prev.map((rt) =>
          rt.id === vacateTenant.id ||
          (normalizePhoneLast10(rt.phone) &&
            normalizePhoneLast10(rt.phone) === normalizePhoneLast10(vacateTenant.phone))
            ? {
                ...rt,
                status: 'Vacated',
                isVacated: true,
                vacatedDate: cleanDate,
                vacatedTime: cleanTime,
              }
            : rt
        )
      );

      setVacateTenant(null);
      Alert.alert(t('saved_title'), t('vacate_time_saved_msg', { name: vacateTenant.name }));
    } catch {
      Alert.alert(t('error'), t('failed_save_vacate_time'));
    } finally {
      setSavingVacate(false);
    }
  }, [vacateTenant, isReadOnly, editVacatedDate, editVacatedTime, propertyId, floors, setFloors, t]);

  const propertyName = property?.name || t('rennto_property');

  const runDownload = useCallback(
    async (tenant: EnrichedTenant) => {
      setDownloadingId(tenant.id);
      try {
        await exportTenantAadhaar(tenant, propertyName, t);
      } catch {
        Alert.alert(t('download_failed_title'), t('unable_prepare_aadhaar_file'));
      } finally {
        setDownloadingId(null);
      }
    },
    [propertyName, t]
  );

  const handleDownloadPress = useCallback(
    (tenant: EnrichedTenant) => {
      if (
        !resolveAadhaarFrontUri(tenant) &&
        !resolveAadhaarBackUri(tenant) &&
        !resolveAadhaarNumber(tenant)
      ) {
        Alert.alert(
          t('aadhaar_not_uploaded_title'),
          t('aadhaar_not_uploaded_prompt', { name: tenant.name }),
          [
            { text: t('cancel'), style: 'cancel' },
            { text: t('upload_aadhaar_btn'), onPress: () => openTenantModal(tenant) },
            {
              text: t('download_kyc_pdf'),
              onPress: () => {
                void runDownload(tenant);
              },
            },
          ]
        );
        return;
      }
      void runDownload(tenant);
    },
    [openTenantModal, runDownload, t]
  );

  return {
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    refreshing,
    onRefresh,
    stats,
    filteredTenants,
    totalTenantsCount: combinedTenants.length,
    revealedIds,
    downloadingId,
    selectedTenant,
    editAadhaarNumber,
    editAadhaarFrontUri,
    editAadhaarBackUri,
    savingAadhaar,
    paymentHistoryTenant,
    vacateTenant,
    editVacatedDate,
    setEditVacatedDate,
    editVacatedTime,
    setEditVacatedTime,
    savingVacate,
    toggleRevealAadhaar,
    openTenantModal,
    closeTenantModal,
    openPaymentHistoryModal,
    closePaymentHistoryModal,
    openVacateModal,
    closeVacateModal,
    updateAadhaarDigits,
    pickAadhaarPhoto,
    saveAadhaarDetails,
    saveVacateDetails,
    handleDownloadPress,
  };
}
