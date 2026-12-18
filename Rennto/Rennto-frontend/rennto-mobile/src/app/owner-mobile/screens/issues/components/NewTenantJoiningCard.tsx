import React from 'react';
import { View, Text, TouchableOpacity, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../utils/translations/domainLabels';
import {
  TenantRequestItem,
  TenantRequestStatus,
} from '../../../../../context/TenantRequestsContext';
import styles from './NewTenantJoiningCard.styles';
import { STATUS_THEMES, formatRentAmount } from './NewTenantJoiningCard.helpers';
import { NewTenantStatusSections } from './NewTenantStatusSections';
export { formatRentAmount };

interface NewTenantJoiningCardProps {
  request: TenantRequestItem;
  onRequestAction: (action: 'approve' | 'reject', request: TenantRequestItem) => void;
  onUpdateStatus: (id: string, status: TenantRequestStatus) => void;
  onReviewIdProof?: (request: TenantRequestItem) => void;
  onAllotRoom?: (request: TenantRequestItem) => void;
}

export const NewTenantJoiningCard: React.FC<NewTenantJoiningCardProps> = ({
  request,
  onRequestAction,
  onUpdateStatus,
  onReviewIdProof,
  onAllotRoom,
}) => {
  const { t } = useLanguage();
  const statusTheme = STATUS_THEMES[request.status] || STATUS_THEMES.Pending;
  const localizedStatus =
    request.status === 'Approved'
      ? t('approved_status')
      : request.status === 'Rejected'
      ? t('rejected_status')
      : t('pending_status_short');
  const isAllotted = Boolean(request.currentRoom && request.currentBed);
  const isPaid =
    request.paymentStatus === 'Fully Paid' ||
    request.paymentStatus === 'Advance Paid' ||
    Boolean(request.paidAmount && Number(request.paidAmount) > 0);
  const isAadhaarSubmitted =
    request.idProofStatus === 'Submitted' ||
    request.idProofStatus === 'Approved' ||
    (request.idProofStatus !== 'Rejected' &&
      Boolean(request.aadhaarFrontImage || request.aadhaarBackImage));
  const isVerificationDone = isAadhaarSubmitted || isPaid;

  const handleCall = () => {
    if (!request.phone) {
      Alert.alert(t('phone_not_available'), t('no_phone_found_tenant'));
      return;
    }
    Linking.openURL(`tel:${request.phone}`).catch(() => {
      Alert.alert(t('unable_make_call'), t('phone_number_value', { phone: request.phone }));
    });
  };

  return (
    <View style={styles.card}>
      {/* 1. TOP HEADER: TENANT INFO, NEW JOINING TAG & STATUS */}
      <View style={styles.topRow}>
        <View style={styles.tenantInfoWrap}>
          <View style={styles.avatar}>
            <Ionicons name="person-add" size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.tenantName} numberOfLines={1}>
                {request.tenantName}
              </Text>
            </View>
            <View style={styles.phoneRow}>
              <Ionicons name="call" size={11} color="#64748B" />
              <Text style={styles.phoneText}>{request.phone}</Text>
              <Text style={styles.bullet}>•</Text>
              <Ionicons name="business" size={11} color="#64748B" />
              <Text style={styles.propertyText} numberOfLines={1}>
                {request.propertyName}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.badgeColumn}>
          {/* Category Tag */}
          <View style={styles.categoryBadge}>
            <Ionicons name="sparkles" size={10} color="#7C3AED" />
            <Text style={styles.categoryBadgeText}>{t('new_joining_badge')}</Text>
          </View>

          {/* Status Badge */}
          <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg }]}>
            <Ionicons name={statusTheme.icon} size={11} color={statusTheme.text} />
            <Text style={[styles.statusBadgeText, { color: statusTheme.text }]}>
              {localizedStatus}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. BOOKING DETAILS GRID (4 TILES - NO FLOOR/ROOM/BED) */}
      <View style={styles.bookingGrid}>
        {/* Tile 1: Check-in Date */}
        <View style={styles.gridTile}>
          <View style={styles.gridIconWrap}>
            <Ionicons name="calendar-outline" size={14} color="#7C3AED" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.gridLabel}>{t('checkin_date_upper')}</Text>
            <Text style={styles.gridValue}>
              {request.checkInDate || t('immediate_label')}
            </Text>
          </View>
        </View>

        {/* Tile 2: AC / Non-AC */}
        <View style={styles.gridTile}>
          <View
            style={[
              styles.gridIconWrap,
              {
                backgroundColor:
                  request.roomAcType === 'AC' ? '#E0F2FE' : '#F1F5F9',
              },
            ]}
          >
            <Ionicons
              name={request.roomAcType === 'AC' ? 'snow-outline' : 'leaf-outline'}
              size={14}
              color={request.roomAcType === 'AC' ? '#0284C7' : '#64748B'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.gridLabel}>{t('room_type_upper')}</Text>
            <Text style={styles.gridValue}>
              {request.roomAcType?.toUpperCase() === 'AC' ? t('ac_label') : t('non_ac_label')}
            </Text>
          </View>
        </View>

        {/* Tile 3: Sharing Preference */}
        <View style={styles.gridTile}>
          <View style={[styles.gridIconWrap, { backgroundColor: '#EDE9FE' }]}>
            <Ionicons name="people-outline" size={14} color="#6D28D9" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.gridLabel}>{t('sharing_pref_upper')}</Text>
            <Text style={styles.gridValue}>
              {localizeSharingText(request.sharing || '2 Sharing', t)}
            </Text>
          </View>
        </View>

        {/* Tile 4: Monthly Rent */}
        <View style={styles.gridTile}>
          <View style={[styles.gridIconWrap, { backgroundColor: '#DCFCE7' }]}>
            <Ionicons name="cash-outline" size={14} color="#16A34A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.gridLabel}>{t('monthly_rent_upper')}</Text>
            <Text style={[styles.gridValue, { color: '#16A34A', fontWeight: '800' }]}>
              {formatRentAmount(request.monthlyRent)}
            </Text>
          </View>
        </View>
      </View>

      <NewTenantStatusSections
        request={request}
        isAllotted={isAllotted}
        isPaid={isPaid}
        onAllotRoom={onAllotRoom}
        onReviewIdProof={onReviewIdProof}
      />

      {/* 3. FOOTER: SUBMISSION TIME & ACTION BUTTONS */}
      <View style={styles.footer}>
        <View style={styles.footerMetaRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
            <Ionicons name="time-outline" size={12} color="#94A3B8" />
            <Text style={styles.dateText} numberOfLines={1}>
              {t('requested_prefix')}: {request.createdAt}
            </Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          {/* Call Tenant */}
          <TouchableOpacity
            onPress={handleCall}
            style={[styles.actionBtn, styles.callBtn]}
            activeOpacity={0.7}
          >
            <Ionicons name="call" size={13} color="#2563EB" />
            <Text style={[styles.actionBtnText, { color: '#2563EB' }]}>
              {t('call_action')}
            </Text>
          </TouchableOpacity>

          {/* 1. All Verification Done & Ready for Allotment: SHOW ONLY ONE BUTTON "Allot Bed Now" */}
          {!isAllotted && isVerificationDone && request.status !== 'Rejected' ? (
            onAllotRoom && (
              <TouchableOpacity
                onPress={() => onAllotRoom(request)}
                style={[styles.actionBtn, styles.allotBedSingleFullBtn]}
                activeOpacity={0.8}
              >
                <Ionicons name="bed" size={15} color="#FFFFFF" />
                <Text style={styles.allotBedSingleFullBtnText}>{t('allot_bed_now')}</Text>
              </TouchableOpacity>
            )
          ) : null}

          {/* 2. Room & Bed Already Allotted */}
          {isAllotted && request.status !== 'Rejected' ? (
            <>
              {onAllotRoom && (
                <TouchableOpacity
                  onPress={() => onAllotRoom(request)}
                  style={[styles.actionBtn, styles.changeBedActionBtn]}
                  activeOpacity={0.7}
                >
                  <Ionicons name="create-outline" size={13} color="#15803D" />
                  <Text
                    style={[styles.actionBtnText, { color: '#15803D' }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {t('change_bed_btn')}
                  </Text>
                </TouchableOpacity>
              )}

              {/* If owner needs to cancel booking after payment & allotment, show Cancel & Refund */}
              {isPaid && (
                <TouchableOpacity
                  onPress={() => onRequestAction('reject', request)}
                  style={[styles.actionBtn, styles.refundBtn]}
                  activeOpacity={0.7}
                >
                  <Ionicons name="cash-outline" size={13} color="#DC2626" />
                  <Text
                    style={[styles.actionBtnText, { color: '#DC2626', fontSize: 11 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {t('cancel_and_refund_short')}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          ) : null}

          {/* 3. Pending Initial Request (Verification not yet completed & Not paid) */}
          {!isAllotted && !isVerificationDone && request.status === 'Pending' ? (
            <>
              <TouchableOpacity
                onPress={() => onRequestAction('approve', request)}
                style={[styles.actionBtn, styles.approveBtn]}
                activeOpacity={0.7}
              >
                <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                <Text style={[styles.actionBtnText, { color: '#16A34A' }]}>
                  {t('approve_action')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onRequestAction('reject', request)}
                style={[styles.actionBtn, styles.rejectBtn]}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle" size={14} color="#DC2626" />
                <Text style={[styles.actionBtnText, { color: '#DC2626' }]}>
                  {t('reject_action')}
                </Text>
              </TouchableOpacity>
            </>
          ) : null}

          {/* 4. Rejected / Cancelled Booking */}
          {request.status === 'Rejected' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(request.id, 'Pending')}
              style={[styles.actionBtn, styles.reopenBtn]}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh-outline" size={13} color="#475569" />
              <Text style={[styles.actionBtnText, { color: '#475569' }]}>
                {t('re_evaluate_btn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};
