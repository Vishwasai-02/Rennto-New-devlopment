import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';
import { TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import styles from './NewTenantJoiningCard.styles';

interface NewTenantStatusSectionsProps {
  request: TenantRequestItem;
  isAllotted: boolean;
  isPaid: boolean;
  onAllotRoom?: (request: TenantRequestItem) => void;
  onReviewIdProof?: (request: TenantRequestItem) => void;
}

export const NewTenantStatusSections: React.FC<NewTenantStatusSectionsProps> = ({
  request,
  isAllotted,
  isPaid,
  onAllotRoom,
  onReviewIdProof,
}) => {
  const { t } = useLanguage();
  const localizedIdStatus =
    request.idProofStatus === 'Approved'
      ? t('approved_status')
      : request.idProofStatus === 'Submitted'
      ? t('submitted_status')
      : request.idProofStatus === 'Rejected'
      ? t('rejected_status')
      : t('not_submitted_status');

  return (
    <>
      {/* 2.4. ROOM & BED ALLOTMENT STATUS SECTION */}
      {isAllotted ? (
        <View style={styles.allotmentSuccessCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
              <Text style={styles.allotmentSuccessTitle}>{t('room_bed_allotted_title')}</Text>
            </View>
            {onAllotRoom && (
              <TouchableOpacity
                onPress={() => onAllotRoom(request)}
                style={styles.changeBedBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="create-outline" size={12} color="#7C3AED" />
                <Text style={styles.changeBedBtnText}>{t('change_bed_btn')}</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.allotmentPillRow}>
            <View style={styles.allotmentPill}>
              <Text style={styles.allotmentPillLabel}>{t('floor_upper')}</Text>
              <Text style={styles.allotmentPillVal}>
                {localizeFloorText(request.currentFloor || 'Floor 1', t)}
              </Text>
            </View>
            <View style={[styles.allotmentPill, { backgroundColor: '#EDE9FE' }]}>
              <Text style={[styles.allotmentPillLabel, { color: '#6D28D9' }]}>{t('room_upper')}</Text>
              <Text style={[styles.allotmentPillVal, { color: '#6D28D9' }]}>
                {localizeRoomText(request.currentRoom || '', t)}
              </Text>
            </View>
            <View style={[styles.allotmentPill, { backgroundColor: '#DCFCE7' }]}>
              <Text style={[styles.allotmentPillLabel, { color: '#15803D' }]}>{t('bed_upper')}</Text>
              <Text style={[styles.allotmentPillVal, { color: '#15803D' }]}>
                {localizeBedText(String(request.currentBed || ''), t)}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.allotmentPromptCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <View style={styles.promptIconWrap}>
              <Ionicons name="bed" size={16} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.allotmentPromptTitle}>{t('bed_not_allotted_yet')}</Text>
              <Text style={styles.allotmentPromptSubtitle}>
                {isPaid
                  ? t('payment_received_allot_now_hint')
                  : t('requires_sharing_ac_room', {
                      sharing: localizeSharingText(request.sharing || '1 Sharing', t),
                      acType:
                        request.roomAcType?.toUpperCase() === 'AC'
                          ? t('ac_label')
                          : t('non_ac_label'),
                    })}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* 2.45. MOVE-IN PAYMENT STATUS SUMMARY */}
      {request.paymentStatus && request.paymentStatus !== 'Pending' && (
        <View style={styles.paymentStatusCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Ionicons name="cash" size={15} color="#16A34A" />
              <Text style={styles.paymentStatusTitle}>
                {request.paymentStatus === 'Fully Paid'
                  ? t('full_payment_confirmed')
                  : t('advance_reservation_paid')}
              </Text>
            </View>
            <View style={styles.paymentAmountBadge}>
              <Text style={styles.paymentAmountText}>
                {request.paidAmount ? `₹${request.paidAmount}` : t('paid_status')}
              </Text>
            </View>
          </View>
          {request.paymentTransactionId ? (
            <Text style={styles.paymentTxId}>
              {t('upi_ref_label')}: {request.paymentTransactionId}
            </Text>
          ) : null}
        </View>
      )}

      {/* 2.5. TENANT ID PROOF (AADHAAR) REVIEW SECTION (FOR ACCEPTED/APPROVED REQUESTS) */}
      {request.status === 'Approved' && (
        <View style={styles.idProofCard}>
          <View style={styles.idProofHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Ionicons
                name="card"
                size={16}
                color={
                  request.idProofStatus === 'Approved'
                    ? '#16A34A'
                    : request.idProofStatus === 'Submitted'
                    ? '#7C3AED'
                    : request.idProofStatus === 'Rejected'
                    ? '#DC2626'
                    : '#D97706'
                }
              />
              <Text style={styles.idProofHeaderTitle}>{t('tenant_id_proof_aadhaar')}</Text>
            </View>

            <View
              style={[
                styles.idProofBadge,
                {
                  backgroundColor:
                    request.idProofStatus === 'Approved'
                      ? '#DCFCE7'
                      : request.idProofStatus === 'Submitted'
                      ? '#EDE9FE'
                      : request.idProofStatus === 'Rejected'
                      ? '#FEE2E2'
                      : '#FEF3C7',
                },
              ]}
            >
              <Text
                style={[
                  styles.idProofBadgeText,
                  {
                    color:
                      request.idProofStatus === 'Approved'
                        ? '#15803D'
                        : request.idProofStatus === 'Submitted'
                        ? '#6D28D9'
                        : request.idProofStatus === 'Rejected'
                        ? '#B91C1C'
                        : '#B45309',
                  },
                ]}
              >
                {localizedIdStatus}
              </Text>
            </View>
          </View>

          {request.idProofStatus === 'Submitted' ? (
            <View style={styles.idProofBodyRow}>
              <Text style={styles.idProofHelperText}>
                {t('tenant_uploaded_aadhaar_photos')}
              </Text>
              <TouchableOpacity
                style={styles.reviewProofBtn}
                onPress={() => onReviewIdProof && onReviewIdProof(request)}
                activeOpacity={0.8}
              >
                <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
                <Text style={styles.reviewProofBtnText}>{t('review_id_proof')}</Text>
              </TouchableOpacity>
            </View>
          ) : request.idProofStatus === 'Approved' ? (
            <View style={styles.idProofBodyRow}>
              <Text style={[styles.idProofHelperText, { color: '#15803D' }]}>
                {t('aadhaar_verified_approved_by_you')}
              </Text>
              <TouchableOpacity
                style={[styles.reviewProofBtn, { backgroundColor: '#16A34A' }]}
                onPress={() => onReviewIdProof && onReviewIdProof(request)}
                activeOpacity={0.8}
              >
                <Ionicons name="eye-outline" size={13} color="#FFFFFF" />
                <Text style={styles.reviewProofBtnText}>{t('view_documents')}</Text>
              </TouchableOpacity>
            </View>
          ) : request.idProofStatus === 'Rejected' ? (
            <View style={styles.idProofBodyRow}>
              <Text style={[styles.idProofHelperText, { color: '#DC2626' }]}>
                {t('id_proof_rejected_awaiting_resubmit')}
              </Text>
              <TouchableOpacity
                style={[styles.reviewProofBtn, { backgroundColor: '#DC2626' }]}
                onPress={() => onReviewIdProof && onReviewIdProof(request)}
                activeOpacity={0.8}
              >
                <Ionicons name="eye-outline" size={13} color="#FFFFFF" />
                <Text style={styles.reviewProofBtnText}>{t('view_details')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.idProofHelperText}>
              {t('awaiting_tenant_upload_aadhaar')}
            </Text>
          )}
        </View>
      )}
    </>
  );
};
