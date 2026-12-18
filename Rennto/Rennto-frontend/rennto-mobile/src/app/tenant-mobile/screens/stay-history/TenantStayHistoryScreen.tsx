import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import { useLanguage } from '../../../../utils/LanguageContext';
import { bookingApi } from '../../../../services/api/bookingApi';
import {
  stayRequestApi,
  doesApprovedVacateMatchStay,
  isVacateDateReached,
} from '../../../../services/api/stayRequestApi';
import {
  formatFloorLabel,
  formatRoomLabel,
  formatBedLabel,
  formatSharingLabel,
  normalizeAcLabel,
} from '../home/HostelDetailsScreen/allottedRoomUtils';
import { styles } from './TenantStayHistoryScreen.styles';

export interface StayRecord {
  id: string;
  hostelName: string;
  category: string;
  sharingType: string;
  roomNumber: string;
  floor: string;
  bedNumber: string;
  checkInDate: string;
  checkOutDate?: string;
  tenancyDuration: string;
  status: 'Active' | 'Vacated';
  monthlyRent: string;
  depositStatus: string;
  address: string;
  wardenName: string;
  wardenPhone: string;
}

export interface TenantStayHistoryScreenProps {
  navigation?: any;
}

export function TenantStayHistoryScreen({ navigation: navProp }: TenantStayHistoryScreenProps) {
  const navHook = useNavigation<any>();
  const navigation = navProp || navHook;
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [refreshing, setRefreshing] = useState(false);
  const [stays, setStays] = useState<StayRecord[]>([]);

  const fetchStayHistory = useCallback(async () => {
    try {
      const [res, stayReqRes, myStayRes] = await Promise.allSettled([
        bookingApi.getMyJoiningRequests(),
        stayRequestApi.getTenantStayRequests(),
        bookingApi.getMyStay(),
      ]);

      const list: any[] =
        res.status === 'fulfilled' &&
        Array.isArray(res.value.data?.data ?? res.value.data)
          ? res.value.data?.data ?? res.value.data
          : [];

      const stayRequestsList: any[] =
        stayReqRes.status === 'fulfilled' &&
        Array.isArray(stayReqRes.value.data?.data ?? stayReqRes.value.data)
          ? stayReqRes.value.data?.data ?? stayReqRes.value.data
          : [];

      const activeStayFromApi =
        myStayRes.status === 'fulfilled'
          ? myStayRes.value.data?.data?.stay ?? myStayRes.value.data?.stay ?? null
          : null;

      const approvedStays: StayRecord[] = list
        .filter(
          (req) =>
            req.status === 'Approved' ||
            (req.status === 'Withdrawn' &&
              Boolean(req.roomNumber || req.currentRoom || req.bedNumber || req.currentBed))
        )
        .map((req, idx) => {
          const rawRoom = req.currentRoom || req.roomNumber;
          const rawFloor = req.currentFloor || req.floor;
          const rawBed = req.currentBed || req.bedNumber;
          const formattedSharing = formatSharingLabel(req.sharing || req.currentSharing);
          const acLabel = normalizeAcLabel(req.roomAcType || req.room_ac_type, Boolean(req.isAc));
          const sharingDisplay = formattedSharing
            ? `${formattedSharing} (${acLabel})`
            : acLabel;

          const matchedVacate = stayRequestsList.find((v) =>
            doesApprovedVacateMatchStay(v, {
              propertyId: req.propertyId,
              propertyName: req.propertyName,
              createdAt: req.createdAt || req.created_at || null,
              createdAtIso: req.createdAtIso || null,
              updatedAt: req.updatedAt || req.updated_at || null,
            })
          );
          const isVacated = req.status === 'Withdrawn' || Boolean(matchedVacate) || idx !== 0;

          return {
            id: String(req.id),
            hostelName: req.propertyName || 'Hostel',
            category: req.stayType || req.stayCategory || 'Hostel',
            sharingType: sharingDisplay,
            roomNumber: rawRoom ? formatRoomLabel(rawRoom) : 'Room Pending',
            floor: rawFloor ? formatFloorLabel(rawFloor) : 'Ground Floor',
            bedNumber: rawBed ? formatBedLabel(rawBed) : 'Bed Pending',
            checkInDate: req.checkInDate || '',
            checkOutDate: matchedVacate?.effectiveDate || undefined,
            tenancyDuration: isVacated ? 'Previous Stay' : 'Current Stay',
            status: isVacated ? 'Vacated' : 'Active',
            monthlyRent: req.monthlyRent
              ? `₹${parseFloat(req.monthlyRent || '0').toLocaleString('en-IN')}/mo`
              : '',
            depositStatus: req.paymentStatus || 'Pending',
            address: req.address || req.location || req.city || '',
            wardenName: req.wardenName || req.ownerName || 'Owner',
            wardenPhone: req.wardenPhone || req.ownerMobile || '',
          };
        });

      // Include current active stay from /tenants/me/stay if not already in approvedStays
      if (
        activeStayFromApi &&
        !approvedStays.some(
          (s) =>
            s.status === 'Active' &&
            (s.id === String(activeStayFromApi.id) ||
              (activeStayFromApi.propertyName &&
                s.hostelName.trim().toLowerCase() ===
                  String(activeStayFromApi.propertyName).trim().toLowerCase()))
        )
      ) {
        const rawRoom = activeStayFromApi.currentRoom || activeStayFromApi.roomNumber;
        const rawFloor = activeStayFromApi.currentFloor || activeStayFromApi.floor;
        const rawBed = activeStayFromApi.currentBed || activeStayFromApi.bedNumber;
        const formattedSharing = formatSharingLabel(
          activeStayFromApi.sharing || activeStayFromApi.currentSharing
        );
        const acLabel = normalizeAcLabel(
          activeStayFromApi.roomAcType || activeStayFromApi.room_ac_type,
          Boolean(activeStayFromApi.isAc)
        );
        approvedStays.unshift({
          id: String(activeStayFromApi.id || `active-${Date.now()}`),
          hostelName: activeStayFromApi.propertyName || activeStayFromApi.hostelName || 'Hostel',
          category: activeStayFromApi.stayType || activeStayFromApi.stayCategory || 'Hostel',
          sharingType: formattedSharing ? `${formattedSharing} (${acLabel})` : acLabel,
          roomNumber: rawRoom ? formatRoomLabel(rawRoom) : 'Room Pending',
          floor: rawFloor ? formatFloorLabel(rawFloor) : 'Ground Floor',
          bedNumber: rawBed ? formatBedLabel(rawBed) : 'Bed Pending',
          checkInDate: activeStayFromApi.checkInDate || '',
          tenancyDuration: 'Current Stay',
          status: 'Active',
          monthlyRent: activeStayFromApi.monthlyRent
            ? `₹${parseFloat(activeStayFromApi.monthlyRent || '0').toLocaleString('en-IN')}/mo`
            : '',
          depositStatus: activeStayFromApi.paymentStatus || 'Active',
          address: activeStayFromApi.address || activeStayFromApi.location || '',
          wardenName: activeStayFromApi.wardenName || activeStayFromApi.ownerName || 'Owner',
          wardenPhone: activeStayFromApi.wardenPhone || activeStayFromApi.ownerMobile || '',
        });
      }

      // Add vacated stays from approved Vacate Notices whose joining request was already deleted
      const vacatedFromNotices: StayRecord[] = stayRequestsList
        .filter((v) => {
          const st = String(v?.status || '').toLowerCase();
          const rt = String(v?.requestType || v?.type || '').toLowerCase();
          return (
            (st === 'approved' || st === 'accepted') &&
            rt.includes('vacate') &&
            isVacateDateReached(v?.effectiveDate)
          );
        })
        .filter((v) => {
          const vName = String(v.propertyName || '').trim().toLowerCase();
          return !approvedStays.some(
            (s) =>
              s.status === 'Vacated' &&
              vName &&
              s.hostelName.trim().toLowerCase() === vName &&
              (!v.effectiveDate || !s.checkOutDate || s.checkOutDate === v.effectiveDate)
          );
        })
        .map((v) => {
          const formattedSharing = formatSharingLabel(v.currentSharing || v.preferredSharing);
          const acLabel = normalizeAcLabel(v.roomAcType, false);
          return {
            id: `vacate-${v.id}`,
            hostelName: v.propertyName || 'Hostel',
            category: 'Hostel',
            sharingType: formattedSharing ? `${formattedSharing} (${acLabel})` : acLabel,
            roomNumber: v.currentRoom ? formatRoomLabel(v.currentRoom) : 'Room',
            floor: v.currentFloor ? formatFloorLabel(v.currentFloor) : 'Floor',
            bedNumber: v.currentBed ? formatBedLabel(v.currentBed) : 'Bed',
            checkInDate: v.dateSubmitted || v.createdAt || '',
            checkOutDate: v.effectiveDate || v.dateSubmitted || 'Vacated',
            tenancyDuration: 'Previous Stay',
            status: 'Vacated' as const,
            monthlyRent: v.requestedRent
              ? `₹${parseFloat(v.requestedRent || '0').toLocaleString('en-IN')}/mo`
              : '',
            depositStatus: 'Vacated',
            address: '',
            wardenName: v.ownerName || 'Owner',
            wardenPhone: '',
          };
        });

      const combinedStays = [
        ...approvedStays.filter((s) => s.status === 'Active'),
        ...approvedStays.filter((s) => s.status === 'Vacated'),
        ...vacatedFromNotices,
      ];

      setStays(combinedStays);
    } catch {
      // keep current state on network failure
    }
  }, []);

  useEffect(() => {
    fetchStayHistory();
  }, [fetchStayHistory]);

  useFocusEffect(
    useCallback(() => {
      fetchStayHistory();
    }, [fetchStayHistory])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchStayHistory();
    } finally {
      setRefreshing(false);
    }
  };

  const activeCount = stays.filter((s) => s.status === 'Active').length;
  const pastCount = stays.filter((s) => s.status === 'Vacated').length;

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('TenantProfile');
    }
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => Alert.alert(t('dial_title'), phone));
  };

  const handleWhatsApp = (phone: string) => {
    const clean = phone.replace(/\D/g, '');
    Linking.openURL(`whatsapp://send?phone=${clean}`).catch(() => Alert.alert(t('whatsapp_error'), t('could_not_open_messaging')));
  };

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#6D28D9" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.75}>
              <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>{t('stay_history') || 'Stay History'}</Text>
              <Text style={styles.headerSubtitle}>{t('active_residency_previous') || 'Active residency & previous stays'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.summaryBanner}>
          <View>
            <Text style={styles.summaryText}>{stays.length} {t('stay_records_found') || 'Stay Records Found'}</Text>
            <Text style={styles.summarySub}>
              {activeCount} {t('verified_resident') || 'Active Residency'} • {pastCount} {t('vacated_caps') || 'Past Tenancy'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          stays.length === 0 && { flexGrow: 1, justifyContent: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6D28D9']} />}
      >
        {stays.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../assets/images/empty_stay.png')}
            title={t('no_stay_history') || 'No Stay History'}
            subtitle={t('no_stay_history_sub') || 'Your past and current hostel tenancies, check-in dates, and room records will appear here.'}
            actionLabel={t('explore_hostels') || 'Explore Hostels'}
            onAction={() => navigation?.navigate?.('Hostels')}
          />
        ) : (
          stays.map((item) => {
          const isActive = item.status === 'Active';
          return (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>{item.hostelName}</Text>
                <View style={isActive ? styles.badgeActive : styles.badgeVacated}>
                  <Text style={isActive ? styles.badgeActiveText : styles.badgeVacatedText}>
                    {isActive ? `● ${t('current') || 'CURRENT'}` : (t('vacated_caps') || 'VACATED')}
                  </Text>
                </View>
              </View>
              <Text style={styles.propertyText}>{item.category} • {item.sharingType}</Text>

              <View style={styles.detailRow}>
                <Ionicons name="bed-outline" size={15} color="#64748B" />
                <Text style={styles.detailText}>{item.roomNumber}, {item.bedNumber} ({item.floor})</Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={15} color="#64748B" />
                <Text style={styles.detailText}>
                  {item.checkInDate} {item.checkOutDate ? `to ${item.checkOutDate}` : `(${item.tenancyDuration})`}
                </Text>
              </View>

              {(Boolean(item.monthlyRent) || Boolean(item.depositStatus)) && (
                <View style={styles.detailRow}>
                  <Ionicons name="cash-outline" size={15} color="#64748B" />
                  <Text style={styles.detailText}>
                    {[item.monthlyRent, item.depositStatus].filter(Boolean).join(' • ')}
                  </Text>
                </View>
              )}

              {Boolean(item.address) && (
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={15} color="#64748B" />
                  <Text style={[styles.detailText, { flex: 1 }]}>{item.address}</Text>
                </View>
              )}

              {/* Warden Contact Card */}
              <View style={styles.contactRow}>
                <View>
                  <Text style={styles.wardenName}>{item.wardenName} (Warden)</Text>
                  {Boolean(item.wardenPhone) && (
                    <Text style={styles.wardenPhone}>{item.wardenPhone}</Text>
                  )}
                </View>
                {Boolean(item.wardenPhone) && (
                  <View style={styles.contactBtns}>
                    <TouchableOpacity
                      style={styles.circleBtn}
                      onPress={() => handleCall(item.wardenPhone)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="call" size={14} color="#6D28D9" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.circleBtn, styles.whatsappBtn]}
                      onPress={() => handleWhatsApp(item.wardenPhone)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="logo-whatsapp" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        })
      )}
      </ScrollView>
    </View>
  );
}

export default TenantStayHistoryScreen;

