import React from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { styles as s } from './HostelBottomActionBar.styles';
import { SharingType } from './hostel.data';
import {
  formatAllotmentStatus,
} from './allottedRoomUtils';
import {
  localizeAllotmentStatusText,
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

export interface HostelBottomActionBarProps {
  selectedSharing: SharingType;
  isAcSelected: boolean;
  hasAcSupport?: boolean;
  monthlyPrice: number;
  onScheduleVisit: () => void;
  onBookNow: () => void;
  onWithdrawRequest?: () => void;
  onUploadIdProof?: () => void;
  onPayMoveIn?: () => void;
  onSelectRoomBed?: () => void;
  onOpenStay?: () => void;
  isRequested?: boolean;
  requestStatus?: 'Pending' | 'Approved' | 'Rejected' | 'Withdrawn' | string;
  idProofStatus?: 'Not Submitted' | 'Submitted' | 'Approved' | 'Rejected' | string;
  paymentStatus?: 'Pending' | 'Advance Paid' | 'Fully Paid' | string;
  category?: string;
  roomNumber?: string;
  bedNumber?: string;
  floor?: string;
  bookedSharing?: string;
  bookedRoomAcType?: string;
  bookedMonthlyRent?: number;
  mode?: 'booking' | 'selectRoomBed';
  wardenPhone?: string;
  scheduledVisit?: any;
  onViewVisitDetails?: (visit: any) => void;
  isLoadingRequestStatus?: boolean;
  activeOtherStayPropertyName?: string;
}

export function HostelBottomActionBar({
  selectedSharing,
  isAcSelected,
  hasAcSupport = true,
  monthlyPrice,
  onScheduleVisit,
  onBookNow,
  onWithdrawRequest,
  onUploadIdProof,
  onPayMoveIn,
  onSelectRoomBed,
  onOpenStay,
  isRequested = false,
  requestStatus = 'Pending',
  idProofStatus = 'Not Submitted',
  paymentStatus = 'Pending',
  category,
  roomNumber,
  bedNumber,
  floor,
  bookedSharing,
  bookedRoomAcType,
  bookedMonthlyRent,
  scheduledVisit,
  onViewVisitDetails,
  isLoadingRequestStatus = false,
  activeOtherStayPropertyName,
}: HostelBottomActionBarProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const handleBooking = onBookNow || onSelectRoomBed || (() => { });
  const handleWithdraw = onWithdrawRequest || (() => { });
  const handleUploadProof = onUploadIdProof || (() => { });
  const handlePay = onPayMoveIn || handleUploadProof;

  const isAccepted = requestStatus === 'Approved';
  const isPending = isRequested && requestStatus === 'Pending';
  const isPaid = paymentStatus === 'Fully Paid' || paymentStatus === 'Advance Paid';
  const isExisting =
    category === 'Existing Tenant' ||
    category === 'Existing Resident' ||
    category?.toLowerCase().includes('existing');

  const allottedSharing = localizeSharingText(bookedSharing || selectedSharing, t);
  const allottedAcLabel = bookedRoomAcType
    ? bookedRoomAcType.toUpperCase() === 'AC'
      ? t('ac_label')
      : t('non_ac_label')
    : isAcSelected
      ? t('ac_label')
      : t('non_ac_label');
  const allottedRent =
    bookedMonthlyRent && bookedMonthlyRent > 0 ? bookedMonthlyRent : monthlyPrice;

  return (
    <View
      style={[
        s.bottomBar,
        {
          paddingBottom: Math.max(insets.bottom + 8, 14),
          paddingLeft: Math.max(insets.left + 8, 16),
          paddingRight: Math.max(insets.right + 8, 16),
        },
      ]}
    >
      {/* Case 1: Owner has ACCEPTED the request -> Enable Upload ID Proof or Pay to Join (or Allotted for Existing Resident / Allotted New Tenant) */}
      {isAccepted ? (
        <View style={s.withdrawContainer}>
          {isExisting || roomNumber ? (
            <>
              <Text style={s.acceptedBadgeText}>
                {roomNumber
                  ? `${t('room_allotted_title')} ✅ ${localizeRoomText(roomNumber, t)}${bedNumber ? ` • ${localizeBedText(bedNumber, t)}` : ''}`
                  : t('room_allotted_resident_active')}
              </Text>
              <TouchableOpacity
                style={[s.verifiedButton, { backgroundColor: '#16A34A' }]}
                activeOpacity={0.85}
                onPress={() => {
                  const alertButtons: any[] = [{ text: t('close'), style: 'cancel' }];
                  if (!isPaid && !isExisting && onPayMoveIn) {
                    alertButtons.push({
                      text: t('pay_to_move_in_btn'),
                      onPress: onPayMoveIn,
                    });
                  }
                  if (onOpenStay) {
                    alertButtons.push({
                      text: t('open_my_stay_btn'),
                      onPress: onOpenStay,
                    });
                  }
                  Alert.alert(
                    t('room_allotted_by_owner_title'),
                    t('room_allotted_by_owner_details', {
                      floor: localizeFloorText(floor, t),
                      room: localizeRoomText(roomNumber, t),
                      bed: localizeBedText(bedNumber, t),
                      sharing: allottedSharing,
                      acType: allottedAcLabel,
                      rent: allottedRent.toLocaleString('en-IN'),
                      status: localizeAllotmentStatusText(paymentStatus, category, t) || formatAllotmentStatus(paymentStatus, category),
                    }),
                    alertButtons
                  );
                }}
              >
                <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
                <Text style={s.uploadIdProofButtonText}>
                  {roomNumber ? `${t('allotted_status')} 🏠 ${localizeRoomText(roomNumber, t)}` : `${t('allotted_status')} 🏠`}
                </Text>
              </TouchableOpacity>
            </>
          ) : idProofStatus === 'Approved' ? (
            isPaid ? (
              <>
                <Text style={s.acceptedBadgeText}>
                  {paymentStatus === 'Fully Paid' ? t('fully_paid_movein_ready') : t('advance_paid_movein_ready')}
                </Text>
                <TouchableOpacity
                  style={[s.verifiedButton, { backgroundColor: '#16A34A' }]}
                  activeOpacity={0.85}
                  onPress={handlePay}
                >
                  <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
                  <Text style={s.uploadIdProofButtonText}>{t('movein_ready_btn')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={s.acceptedBadgeText}>{t('id_proof_verified_label')} ✅</Text>
                <TouchableOpacity
                  style={[s.verifiedButton, { backgroundColor: '#7C3AED' }]}
                  activeOpacity={0.85}
                  onPress={handlePay}
                >
                  <Ionicons name="card" size={16} color="#FFFFFF" />
                  <Text style={s.uploadIdProofButtonText}>{t('pay_to_move_in_btn')}</Text>
                </TouchableOpacity>
              </>
            )
          ) : idProofStatus === 'Submitted' ? (
            <>
              <Text style={s.submittedBadgeText}>{t('id_proof_under_review_badge')}</Text>
              <TouchableOpacity
                style={s.uploadIdProofButton}
                activeOpacity={0.85}
                onPress={handleUploadProof}
              >
                <Ionicons name="eye-outline" size={16} color="#FFFFFF" />
                <Text style={s.uploadIdProofButtonText}>{t('view_id_proof')}</Text>
              </TouchableOpacity>
            </>
          ) : idProofStatus === 'Rejected' ? (
            <>
              <Text style={[s.pendingBadgeText, { color: '#DC2626' }]}>{t('id_proof_rejected_title')} ⚠️</Text>
              <TouchableOpacity
                style={[s.uploadIdProofButton, { backgroundColor: '#DC2626' }]}
                activeOpacity={0.85}
                onPress={handleUploadProof}
              >
                <Ionicons name="refresh-outline" size={16} color="#FFFFFF" />
                <Text style={s.uploadIdProofButtonText}>{t('reupload_id_proof_btn')}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={s.acceptedBadgeText}>{t('request_accepted_badge')}</Text>
              <TouchableOpacity
                style={s.uploadIdProofButton}
                activeOpacity={0.85}
                onPress={handleUploadProof}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={s.uploadIdProofButtonText}>{t('upload_id_proof_to_join')}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      ) : isPending ? (
        /* Case 2: Request is Pending -> Tenant can Withdraw Request */
        <View style={s.withdrawContainer}>
          <Text style={s.pendingBadgeText}>
            {isExisting ? t('existing_resident_verification_pending') : t('pending_approval_badge')}
          </Text>
          <TouchableOpacity
            style={s.withdrawButton}
            activeOpacity={0.85}
            onPress={handleWithdraw}
          >
            <Ionicons name="arrow-undo-outline" size={16} color="#FFFFFF" />
            <Text style={s.withdrawButtonText}>{t('withdraw_request')}</Text>
          </TouchableOpacity>
        </View>
      ) : isLoadingRequestStatus ? (
        <View style={s.bottomActionsRow}>
          <View style={s.checkingStatusButton}>
            <ActivityIndicator size="small" color="#7C3AED" />
            <Text style={s.checkingStatusText}>{t('checking_status_dots')}</Text>
          </View>
        </View>
      ) : activeOtherStayPropertyName ? (
        <View style={s.withdrawContainer}>
          <Text style={s.acceptedBadgeText}>
            {t('active_stay_at_property', { property: activeOtherStayPropertyName })} 🏠
          </Text>
          <TouchableOpacity
            style={[s.verifiedButton, { backgroundColor: '#16A34A' }]}
            activeOpacity={0.85}
            onPress={() => {
              if (onOpenStay) {
                onOpenStay();
              } else {
                Alert.alert(
                  t('active_stay'),
                  t('already_active_stay_vacate_first', { property: activeOtherStayPropertyName })
                );
              }
            }}
          >
            <Ionicons name="home" size={16} color="#FFFFFF" />
            <Text style={s.uploadIdProofButtonText}>{t('open_my_stay_btn')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Case 3: Initial State -> Schedule Visit & Book Now */
        <View style={s.bottomActionsRow}>
          {scheduledVisit?.status === 'SCHEDULED' ? (
            <TouchableOpacity
              style={[
                s.scheduleVisitButton,
                {
                  backgroundColor: '#EDE9FE',
                  borderColor: '#7C3AED',
                  borderWidth: 1.5,
                  paddingVertical: 7,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => {
                if (onViewVisitDetails) {
                  onViewVisitDetails(scheduledVisit);
                } else {
                  onScheduleVisit();
                }
              }}
            >
              <View style={{ alignItems: 'center' }}>
                <Text style={[s.scheduleVisitText, { color: '#6D28D9', fontWeight: '800' }]}>
                  {t('visit_scheduled_badge')}
                </Text>
                <Text
                  style={{ fontSize: 10, color: '#7C3AED', fontWeight: '600', marginTop: 1 }}
                  numberOfLines={1}
                >
                  {scheduledVisit.visitDate || t('upcoming')}
                </Text>
              </View>
            </TouchableOpacity>
          ) : scheduledVisit?.status === 'CANCELLED' ? (
            <TouchableOpacity
              style={[
                s.scheduleVisitButton,
                {
                  backgroundColor: '#FEF2F2',
                  borderColor: '#FCA5A5',
                  borderWidth: 1.5,
                  paddingVertical: 7,
                },
              ]}
              activeOpacity={0.8}
              onPress={onScheduleVisit}
            >
              <Ionicons name="alert-circle-outline" size={16} color="#EF4444" />
              <View style={{ alignItems: 'flex-start' }}>
                <Text style={[s.scheduleVisitText, { color: '#DC2626', fontWeight: '800' }]}>
                  {t('cancelled')} ⚠️
                </Text>
                <Text style={{ fontSize: 10, color: '#EF4444', fontWeight: '600', marginTop: 1 }}>
                  {t('reschedule_visit_btn')}
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={s.scheduleVisitButton}
              activeOpacity={0.8}
              onPress={onScheduleVisit}
            >
              <Text style={s.scheduleVisitText}>{t('schedule_visit') || 'Schedule Visit'}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={s.bookNowButton}
            activeOpacity={0.85}
            onPress={handleBooking}
          >
            <Ionicons name="flash-outline" size={16} color="#FFFFFF" />
            <Text style={s.bookNowText}>{t('book_now') || 'Book Now'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default HostelBottomActionBar;
