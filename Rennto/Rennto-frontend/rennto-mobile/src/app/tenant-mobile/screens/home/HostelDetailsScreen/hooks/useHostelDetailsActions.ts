import { Alert, Share } from 'react-native';
import { bookingApi } from '../../../../../../services/api/bookingApi';
import { PropertyItem } from '../../types';
import { SharingType } from '../hostel.data';
import { resolveBookedOrAllottedDetails } from '../allottedRoomUtils';
import {
  getCachedMyJoiningRequests,
  normalizeJoiningStatus,
  setCachedMyJoiningRequests,
} from '../../../../../../services/api/tenantBookingCache';
import { useLanguage } from '../../../../../../utils/LanguageContext';

export interface UseHostelDetailsActionsParams {
  navigation?: any;
  onBack?: () => void;
  title: string;
  property?: PropertyItem;
  joiningRequest: any;
  currentMonthlyPrice: number;
  selectedSharing: SharingType;
  isAcSelected: boolean;
  fetchActiveJoiningRequest: () => Promise<void>;
  setIsBookingRequested: (val: boolean) => void;
  setRequestStatus: (status: string) => void;
  setJoiningRequest: (req: any) => void;
  setIdProofStatus: (status: string) => void;
  setIsVisitModalOpen: (open: boolean) => void;
  setIsTenantTypeModalOpen: (open: boolean) => void;
  setIsNewTenantModalOpen: (open: boolean) => void;
  setIsExistingTenantModalOpen: (open: boolean) => void;
  setIsIdProofModalOpen: (open: boolean) => void;
  setIsMoveInPaymentModalOpen: (open: boolean) => void;
}

export function useHostelDetailsActions({
  navigation,
  onBack,
  title,
  property,
  joiningRequest,
  currentMonthlyPrice,
  selectedSharing,
  isAcSelected,
  fetchActiveJoiningRequest,
  setIsBookingRequested,
  setRequestStatus,
  setJoiningRequest,
  setIdProofStatus,
  setIsVisitModalOpen,
  setIsTenantTypeModalOpen,
  setIsNewTenantModalOpen,
  setIsExistingTenantModalOpen,
  setIsIdProofModalOpen,
  setIsMoveInPaymentModalOpen,
}: UseHostelDetailsActionsParams) {
  const { t } = useLanguage();
  const handleBack = () => {
    if (onBack) return onBack();
    if (navigation?.goBack) return navigation.goBack();
    if (navigation?.navigate) navigation.navigate('TenantHome');
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title,
        message: t('share_hostel_message', { title }),
      });
    } catch {
      // User cancelled
    }
  };

  const handleBookNow = () => {
    setIsTenantTypeModalOpen(true);
  };

  const handleBookingSuccess = (createdRequest?: any) => {
    if (createdRequest && typeof createdRequest === 'object') {
      const normalizedStatus = normalizeJoiningStatus(createdRequest.status) || 'Pending';
      setJoiningRequest(createdRequest);
      setRequestStatus(normalizedStatus);
      setIdProofStatus(createdRequest.idProofStatus || 'Not Submitted');
      setIsBookingRequested(normalizedStatus === 'Approved' || normalizedStatus === 'Pending');
      if (createdRequest.id) {
        const prevCache = getCachedMyJoiningRequests();
        setCachedMyJoiningRequests([
          createdRequest,
          ...prevCache.filter((r) => String(r?.id) !== String(createdRequest.id)),
        ]);
      }
    } else {
      setIsBookingRequested(true);
      setRequestStatus('Pending');
    }
    fetchActiveJoiningRequest();
  };

  const handleWithdrawRequest = () => {
    Alert.alert(
      t('withdraw_request'),
      t('withdraw_booking_confirm_msg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('withdraw'),
          style: 'destructive',
          onPress: async () => {
            if (joiningRequest?.id) {
              try {
                await bookingApi.withdrawJoiningRequest(joiningRequest.id);
              } catch {
                // local fallback
              }
              const updatedCache = getCachedMyJoiningRequests().filter(
                (r) => String(r?.id) !== String(joiningRequest.id)
              );
              setCachedMyJoiningRequests(updatedCache);
            }
            setIsBookingRequested(false);
            setRequestStatus('Withdrawn');
            setJoiningRequest(null);
            Alert.alert(
              t('request_withdrawn'),
              t('booking_request_withdrawn_msg')
            );
          },
        },
      ]
    );
  };

  const handleOpenIdProofModal = () => {
    setIsIdProofModalOpen(true);
  };

  const handleIdProofSubmitted = (updatedData?: any) => {
    setIdProofStatus('Submitted');
    if (updatedData) {
      setJoiningRequest(updatedData);
    }
    fetchActiveJoiningRequest();
  };

  const handleProceedToMoveInPayment = (options: {
    paymentType: 'Advance' | 'Full';
    amount: number;
    monthlyRent: number;
  }) => {
    setIsMoveInPaymentModalOpen(false);
    const bookedDetails = resolveBookedOrAllottedDetails(property, joiningRequest);
    const resolvedRent = bookedDetails?.monthlyRent || options.monthlyRent || currentMonthlyPrice;
    const resolvedSharing = bookedDetails?.sharing || selectedSharing;
    const resolvedAcLabel = bookedDetails
      ? bookedDetails.roomAcType
      : isAcSelected
        ? 'AC'
        : 'Non-AC';
    if (navigation?.navigate) {
      navigation.navigate('TenantPayment', {
        propertyName: title,
        rent: resolvedRent,
        amount: options.amount,
        paymentType: options.paymentType,
        requestId: joiningRequest?.id || '',
        ownerName: (property as any)?.owner?.name || (property as any)?.ownerName || 'Property Owner',
        ownerPhone: (property as any)?.owner?.phone || (property as any)?.ownerMobile || (property as any)?.contact || '+91 98765 43210',
        upiId: (property as any)?.owner?.upiId || (property as any)?.upiId || 'vikram.sharma@okaxis',
        roomInfo: `${resolvedSharing} (${resolvedAcLabel})`,
        isMoveIn: true,
      });
    }
  };

  const handleSelectNewTenant = () => {
    setIsTenantTypeModalOpen(false);
    setIsNewTenantModalOpen(true);
  };

  const handleSelectExistingTenant = () => {
    setIsTenantTypeModalOpen(false);
    setIsExistingTenantModalOpen(true);
  };

  const handleScheduleVisit = () => {
    if (navigation?.navigate) {
      navigation.navigate('ScheduleVisit', {
        property,
        selectedSharing,
        isAcSelected,
        monthlyPrice: currentMonthlyPrice,
      });
    } else {
      setIsVisitModalOpen(true);
    }
  };

  const handleSelectRoomBed = () => {
    if (navigation?.navigate) {
      navigation.navigate('SelectRoomBed', {
        property,
        selectedSharing,
        isAcSelected,
        monthlyPrice: currentMonthlyPrice,
      });
    } else {
      Alert.alert(t('select_room_and_bed_title'), t('navigate_room_bed_layout'));
    }
  };

  return {
    handleBack,
    handleShare,
    handleBookNow,
    handleBookingSuccess,
    handleWithdrawRequest,
    handleOpenIdProofModal,
    handleIdProofSubmitted,
    handleProceedToMoveInPayment,
    handleSelectNewTenant,
    handleSelectExistingTenant,
    handleScheduleVisit,
    handleSelectRoomBed,
  };
}
