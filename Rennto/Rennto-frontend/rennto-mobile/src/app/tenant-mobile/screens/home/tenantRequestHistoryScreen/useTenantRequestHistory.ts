import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { bookingApi } from '../../../../../services/api/bookingApi';
import {
  stayRequestApi,
  doesApprovedVacateMatchStay,
} from '../../../../../services/api/stayRequestApi';
import { useTenantRequests } from '../../../../../context/TenantRequestsContext';
import { useSilentLiveSync } from '../../../../../hooks/useSilentLiveSync';
import { StayRequestItem, RequestCategory } from './TenantRequestHistoryScreen';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText, localizeRoomText, localizeBedText, localizeSharingText } from '../../../../../utils/translations/domainLabels';

export function useTenantRequestHistory(navigation?: any, onBack?: () => void) {
  const { t } = useLanguage();
  const { requests: contextRequests } = useTenantRequests();
  const isFocused = useIsFocused();

  const initialMappedRequests = useMemo(() => {
    return (contextRequests || [])
      .filter(
        (r) =>
          r.type === 'New Tenant Joining' ||
          r.category === 'New Tenant Joining' ||
          r.type === 'Existing Tenant' ||
          r.category === 'Existing Tenant'
      )
      .map((item) => {
        const isExisting =
          item.category === 'Existing Tenant' || item.type === 'Existing Tenant';
        return {
          id: String(item.id),
          type: (isExisting ? 'Existing Resident' : 'Joining Request') as any,
          propertyName: item.propertyName || t('hostel_booking_label'),
          roomInfo: isExisting
            ? `${localizeFloorText(item.currentFloor, t)} • ${localizeRoomText(item.currentRoom, t)} • ${localizeBedText(String(item.currentBed || ''), t)}${item.sharing ? ` (${localizeSharingText(item.sharing, t)})` : ''}`
            : `${localizeSharingText(item.sharing || '1 Sharing', t)} • ${(item.roomAcType || 'Non-AC') === 'AC' ? t('ac_label') : t('non_ac')} (${t('checkin_colon')} ${item.checkInDate || t('immediate')})`,
          status: (item.status || 'Pending') as any,
          submittedDate: item.createdAt || 'Recent',
          notes: item.adminNote || '',
          adminNote: item.adminNote || '',
          idProofStatus: (item.idProofStatus || 'Not Submitted') as any,
          aadhaarNumber: item.aadhaarNumber || '',
          aadhaarFrontImage: item.aadhaarFrontImage || '',
          aadhaarBackImage: item.aadhaarBackImage || '',
          propertyId: item.propertyId || '',
          paymentStatus: item.paymentStatus || 'Pending',
          paymentType: item.paymentType || '',
          paidAmount: item.paidAmount || '',
          category: item.category || '',
          floor: item.currentFloor || '',
          roomNumber: item.currentRoom || '',
          bedNumber: item.currentBed || '',
          sharing: item.sharing || item.currentSharing || '',
          roomAcType: item.roomAcType || '',
          monthlyRent: item.monthlyRent ?? '',
          rawRequest: item,
        };
      });
  }, [contextRequests]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<RequestCategory>('All');
  const [requests, setRequests] = useState<StayRequestItem[]>(initialMappedRequests);
  const [isLoading, setIsLoading] = useState(initialMappedRequests.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [activeUploadRequest, setActiveUploadRequest] =
    useState<StayRequestItem | null>(null);

  useEffect(() => {
    if (initialMappedRequests.length > 0) {
      setRequests(initialMappedRequests);
      setIsLoading(false);
    }
  }, [initialMappedRequests]);

  const loadRequests = useCallback(async () => {
    try {
      const [joiningRes, stayReqRes] = await Promise.allSettled([
        bookingApi.getMyJoiningRequests(),
        stayRequestApi.getTenantStayRequests(),
      ]);

      const mappedJoining: StayRequestItem[] = [];
      if (joiningRes.status === 'fulfilled') {
        const list = joiningRes.value?.data?.data || joiningRes.value?.data;
        if (Array.isArray(list)) {
          list.forEach((item: any) => {
            const isExisting =
              item.category === 'Existing Tenant' ||
              item.type === 'Existing Tenant' ||
              item.category === 'Existing Resident' ||
              item.type === 'Existing Resident';

            mappedJoining.push({
              id: String(item.id),
              type: (isExisting ? 'Existing Resident' : 'Joining Request') as any,
              propertyName: item.propertyName || t('hostel_booking_label'),
              roomInfo: isExisting
                ? `${localizeFloorText(item.floor || item.currentFloor, t)} • ${localizeRoomText(item.roomNumber || item.currentRoom, t)} • ${localizeBedText(item.bedNumber || item.currentBed, t)}${item.sharing ? ` (${localizeSharingText(item.sharing, t)})` : ''}`
                : `${localizeSharingText(item.sharing || '1 Sharing', t)} • ${(item.roomAcType || 'Non-AC') === 'AC' ? t('ac_label') : t('non_ac')} (${t('checkin_colon')} ${item.checkInDate || t('immediate')})`,
              status: item.status || 'Pending',
              submittedDate: item.createdAt || 'Recent',
              notes: item.adminNote || '',
              adminNote: item.adminNote || '',
              idProofStatus: item.idProofStatus || 'Not Submitted',
              aadhaarNumber: item.aadhaarNumber || '',
              aadhaarFrontImage: item.aadhaarFrontImage || '',
              aadhaarBackImage: item.aadhaarBackImage || '',
              propertyId: item.propertyId || '',
              paymentStatus: item.paymentStatus || 'Pending',
              paymentType: item.paymentType || '',
              paidAmount: item.paidAmount || '',
              category:
                item.category || (isExisting ? 'Existing Tenant' : 'New Tenant Joining'),
              floor: item.floor || item.currentFloor || '',
              roomNumber: item.roomNumber || item.room_number || item.currentRoom || '',
              bedNumber: item.bedNumber || item.bed_number || item.currentBed || '',
              sharing: item.sharing || item.currentSharing || '',
              roomAcType: item.roomAcType || item.room_ac_type || '',
              monthlyRent: item.monthlyRent ?? item.monthly_rent ?? '',
              rawRequest: item,
            });
          });
        }
      }

      const mappedStayReqs: StayRequestItem[] = [];
      let rawStayList: any[] = [];
      if (stayReqRes.status === 'fulfilled') {
        const stayList = stayReqRes.value?.data?.data ?? stayReqRes.value?.data;
        if (Array.isArray(stayList)) {
          rawStayList = stayList;
          stayList.forEach((item: any) => {
            const isVacate =
              item.requestType === 'Vacate Notice' || item.type === 'Vacate Notice';
            const roomBits = [
              item.currentFloor ? localizeFloorText(item.currentFloor, t) : '',
              item.currentRoom ? localizeRoomText(item.currentRoom, t) : '',
              item.currentBed ? localizeBedText(item.currentBed, t) : '',
            ]
              .filter(Boolean)
              .join(' • ');

            mappedStayReqs.push({
              id: String(item.id),
              type: isVacate ? 'Vacate' : 'Hostel Change',
              propertyName: item.propertyName || t('hostel_type'),
              roomInfo: isVacate
                ? `${item.effectiveDate ? `${t('move_out_colon')} ${item.effectiveDate}` : t('vacate_notice')}${roomBits ? ` • ${roomBits}` : ''}`
                : item.target || roomBits || t('room_change'),
              status:
                item.status === 'Pending Approval'
                  ? 'Pending'
                  : (item.status || 'Pending'),
              submittedDate: item.dateSubmitted || 'Recent',
              notes: item.reason || item.adminNote || '',
              adminNote: item.adminNote || '',
              propertyId: item.propertyId || '',
              category: isVacate ? 'Vacate Notice' : 'Room Change',
              floor: item.currentFloor || '',
              roomNumber: item.currentRoom || '',
              bedNumber: item.currentBed || '',
              sharing: item.currentSharing || item.preferredSharing || '',
              roomAcType: item.roomAcType || '',
              monthlyRent: item.requestedRent ?? '',
              rawRequest: item,
            });
          });
        }
      }

      if (joiningRes.status === 'fulfilled' || stayReqRes.status === 'fulfilled') {
        const finalJoining = mappedJoining.map((j) => {
          const isVacated =
            j.status === 'Approved' &&
            rawStayList.some((v) =>
              doesApprovedVacateMatchStay(v, {
                propertyId: j.propertyId,
                propertyName: j.propertyName,
              })
            );
          return isVacated ? { ...j, isVacated: true } : j;
        });
        setRequests([...mappedStayReqs, ...finalJoining]);
      }
    } catch {
      // offline / mock fallback
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useSilentLiveSync({
    fetcher: loadRequests,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'TENANT',
    enabled: true,
  });

  const handleRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const handleWithdraw = (reqId: string) => {
    Alert.alert(
      t('withdraw_request'),
      t('withdraw_booking_confirm_msg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('withdraw'),
          style: 'destructive',
          onPress: async () => {
            try {
              await bookingApi.withdrawJoiningRequest(reqId);
              Alert.alert(
                t('request_withdrawn'),
                t('booking_request_withdrawn_msg')
              );
              loadRequests();
            } catch {
              Alert.alert(t('error'), t('unable_withdraw_request_retry'));
            }
          },
        },
      ]
    );
  };

  const handleOpenIdProof = (item: StayRequestItem) => {
    setActiveUploadRequest(item);
  };

  const handlePayMoveIn = (
    item: StayRequestItem,
    type: 'Advance' | 'Full' = 'Advance'
  ) => {
    const rawRent = item.rawRequest?.monthlyRent;
    const rent =
      parseFloat(String(rawRent || '6500').replace(/[^0-9.]/g, '')) || 6500;
    const amount = type === 'Advance' ? Math.min(2000, rent) : rent;
    if (navigation?.navigate) {
      navigation.navigate('TenantPayment', {
        propertyName: item.propertyName,
        rent,
        amount,
        paymentType: type,
        requestId: item.id,
        ownerName: item.rawRequest?.ownerName || 'Property Owner',
        ownerPhone: item.rawRequest?.ownerMobile || '+91 98765 43210',
        upiId: 'vikram.sharma@okaxis',
        roomInfo: item.roomInfo,
        isMoveIn: true,
      });
    }
  };

  const handleIdProofSubmitted = () => {
    setActiveUploadRequest(null);
    loadRequests();
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('TenantProfile');
    }
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((item) => {
      const matchesCategory =
        selectedFilter === 'All' ||
        (selectedFilter === 'Bookings' && item.type === 'Joining Request') ||
        item.type === selectedFilter;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.propertyName.toLowerCase().includes(query) ||
        item.status.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [requests, selectedFilter, searchQuery]);

  const bookingCount = useMemo(
    () => requests.filter((r) => r.type === 'Joining Request').length,
    [requests]
  );
  const vacateCount = useMemo(
    () => requests.filter((r) => r.type === 'Vacate').length,
    [requests]
  );
  const hostelChangeCount = useMemo(
    () => requests.filter((r) => r.type === 'Hostel Change').length,
    [requests]
  );

  return {
    searchQuery,
    setSearchQuery,
    selectedFilter,
    setSelectedFilter,
    requests,
    filteredRequests,
    isLoading,
    refreshing,
    activeUploadRequest,
    setActiveUploadRequest,
    bookingCount,
    vacateCount,
    hostelChangeCount,
    handleRefresh,
    handleWithdraw,
    handleOpenIdProof,
    handlePayMoveIn,
    handleIdProofSubmitted,
    handleBack,
  };
}
