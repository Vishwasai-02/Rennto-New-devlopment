import React from 'react';
import { View, Text, Image, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  formatFloorLabel,
  formatRoomLabel,
  formatBedLabel,
  formatSharingLabel,
  normalizeAcLabel,
} from '../../home/HostelDetailsScreen/allottedRoomUtils';
import { styles } from './AwaitingAllotmentCard.styles';
import {
  localizePropertyCategory,
  localizeFloorText,
  localizeRoomText,
  localizeBedText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

export interface AwaitingAllotmentCardProps {
  request: any;
  t: (key: string, params?: Record<string, string | number>) => string;
  onPayRent: (request: any, remaining: number, monthlyRent: number) => void;
}

export const AwaitingAllotmentCard: React.FC<AwaitingAllotmentCardProps> = ({
  request,
  t,
  onPayRent,
}) => {
  if (!request) return null;

  const rentNum =
    parseFloat(String(request.monthlyRent || '0').replace(/[^0-9.]/g, '')) || 0;
  const paidNum =
    parseFloat(String(request.paidAmount || '0').replace(/[^0-9.]/g, '')) || 0;
  const remainingNum = Math.max(0, rentNum - paidNum);

  const isPaidInFull =
    request.paymentStatus === 'Fully Paid' || (remainingNum === 0 && paidNum > 0);

  const contactPhone = request.ownerMobile || request.phone || request.wardenPhone || '';

  const handleCall = () => {
    if (!contactPhone) return;
    Linking.openURL(`tel:${contactPhone}`).catch(() => { });
  };

  const handleWhatsApp = () => {
    if (!contactPhone) return;
    const cleanPhone = String(contactPhone).replace(/\D/g, '');
    const url = `whatsapp://send?phone=${cleanPhone}&text=Hi, my joining request for ${request.propertyName || 'the property'} has been approved. Could you please share my allotted room and bed details?`;
    Linking.openURL(url).catch(() => { });
  };

  const isExisting =
    request.category === 'Existing Tenant' ||
    request.type === 'Existing Tenant' ||
    String(request.category || '').toLowerCase().includes('existing');

  const isPending = request.status === 'Pending';

  return (
    <View style={styles.container}>
      {/* 1. Status Banner */}
      <View
        style={[
          styles.statusBanner,
          isPending && { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
        ]}
      >
        <View style={styles.statusIconWrap}>
          <Ionicons
            name={isPending ? 'hourglass-outline' : 'time'}
            size={22}
            color="#D97706"
          />
        </View>
        <View style={styles.statusTextWrap}>
          <Text style={styles.statusTitle}>
            {isPending
              ? isExisting
                ? `${t('resident_verification_pending')} ⏳`
                : `${t('joining_request_pending')} ⏳`
              : `${t('application_approved')} ✅`}
          </Text>
          <Text style={styles.statusSub}>
            {isPending
              ? t('awaiting_owner_approval_allotment')
              : t('awaiting_room_allotment')}
          </Text>
        </View>
      </View>

      {/* 2. Notice Explaining Next Steps */}
      <View style={styles.noticeCard}>
        <Text style={styles.noticeText}>
          {isPending
            ? isExisting
              ? t('existing_resident_claim_notice', {
                  roomDetails: request.roomNumber
                    ? `${localizeRoomText(formatRoomLabel(request.roomNumber), t)}${request.bedNumber ? `, ${localizeBedText(formatBedLabel(request.bedNumber), t)}` : ''}`
                    : t('this_property'),
                })
              : t('joining_request_submitted_notice')
            : t('awaiting_room_desc')}
        </Text>
      </View>

      {/* 3. Property Overview Card */}
      <View style={styles.card}>
        <View style={styles.imageWrap}>
          <Image
            source={
              typeof request.propertyImage === 'string' && request.propertyImage.trim() !== ''
                ? { uri: request.propertyImage }
                : typeof request.coverImage === 'string' && request.coverImage.trim() !== ''
                  ? { uri: request.coverImage }
                  : require('../../../../../../assets/images/property_hostel_banner.jpg')
            }
            style={styles.image}
            resizeMode="cover"
          />
          <View style={styles.imageOverlay} />
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>
              {localizePropertyCategory(request.stayCategory || request.stayType || 'Hostel', t)}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.propertyName}>
            {request.propertyName || request.propertyTitle || t('approved_property')}
          </Text>
          {(request.address || request.location) && (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color="#64748B" />
              <Text style={styles.locationText} numberOfLines={1}>
                {request.address || request.location}
              </Text>
            </View>
          )}

          {/* Preferences Chosen Grid */}
          <View style={styles.grid}>
            <View style={styles.gridBox}>
              <View style={styles.gridLabelRow}>
                <Ionicons name="people-outline" size={13} color="#6D28D9" />
                <Text style={styles.gridLabel}>{t('sharing') || 'Sharing'}</Text>
              </View>
              <Text style={styles.gridValue}>
                {localizeSharingText(
                  formatSharingLabel(request.sharing || request.currentSharing) || 'Standard',
                  t
                )}
              </Text>
              <Text style={styles.gridSub}>
                {localizeSharingText(
                  normalizeAcLabel(request.roomAcType || request.room_ac_type, Boolean(request.isAc)),
                  t
                )}
              </Text>
            </View>

            <View style={styles.gridBox}>
              <View style={styles.gridLabelRow}>
                <Ionicons name="calendar-outline" size={13} color="#059669" />
                <Text style={styles.gridLabel}>{t('check_in') || 'Check-in'}</Text>
              </View>
              <Text style={styles.gridValue}>
                {request.checkInDate || t('immediate')}
              </Text>
              <Text style={styles.gridSub}>{t('expected_move_in')}</Text>
            </View>
          </View>

          {/* Allotment Status Box */}
          <View style={styles.allotmentPendingBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Ionicons name="hourglass-outline" size={15} color="#B45309" />
              <Text style={styles.allotmentPendingTitle}>
                {isExisting ? t('claimed_room_and_bed') : t('room_and_bed_assignment')}
              </Text>
            </View>
            <Text style={styles.allotmentPendingDesc}>
              {isExisting && (request.roomNumber || request.bedNumber) ? (
                <>
                  {request.floor ? `${localizeFloorText(formatFloorLabel(request.floor), t)} • ` : ''}<Text style={{ fontWeight: '700' }}>{localizeRoomText(formatRoomLabel(request.roomNumber), t)}</Text> • <Text style={{ fontWeight: '700' }}>{localizeBedText(formatBedLabel(request.bedNumber), t)}</Text>
                  {'\n'}
                  <Text style={{ color: '#D97706', fontWeight: '700' }}>{t('status_awaiting_owner_verification')}</Text>
                </>
              ) : (
                <>
                  {t('room')}: <Text style={{ fontWeight: '700' }}>{t('pending_assignment')}</Text> • {t('bed')}: <Text style={{ fontWeight: '700' }}>{t('pending_assignment')}</Text>
                </>
              )}
            </Text>
          </View>

          {/* Payment Section */}
          {rentNum > 0 && (
            <View style={styles.paymentBox}>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>{t('monthly_rent') || 'Monthly Rent'}</Text>
                <Text style={styles.paymentValue}>₹{rentNum.toLocaleString('en-IN')}</Text>
              </View>
              {paidNum > 0 && (
                <View style={styles.paymentRow}>
                  <Text style={[styles.paymentLabel, { color: '#059669' }]}>
                    {t('amount_paid') || 'Amount Paid'}
                  </Text>
                  <Text style={[styles.paymentValue, { color: '#059669' }]}>
                    - ₹{paidNum.toLocaleString('en-IN')} ✅
                  </Text>
                </View>
              )}
              <View style={styles.paymentDivider} />
              <View style={styles.paymentRow}>
                <Text style={styles.remainingLabel}>
                  {isPaidInFull ? (t('payment_status') || 'Payment Status') : (t('balance_due') || 'Balance Due')}
                </Text>
                <Text style={[styles.remainingValue, { color: isPaidInFull ? '#059669' : '#DC2626' }]}>
                  {isPaidInFull ? `${t('fully_paid')} ✅` : `₹${remainingNum.toLocaleString('en-IN')}`}
                </Text>
              </View>

              {!isPaidInFull && (
                <TouchableOpacity
                  style={styles.payBtn}
                  onPress={() => onPayRent(request, remainingNum, rentNum)}
                  activeOpacity={0.88}
                >
                  <Ionicons name="card-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.payBtnText}>
                    {t('pay_move_in_rent') || 'Pay Move-in Rent'} • ₹{remainingNum.toLocaleString('en-IN')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Caretaker / Owner Contact */}
          {Boolean(contactPhone) && (
            <View style={styles.contactRow}>
              <View style={styles.contactInfo}>
                <View style={styles.avatarWrap}>
                  <Ionicons name="person" size={16} color="#6D28D9" />
                </View>
                <View>
                  <Text style={styles.contactName}>
                    {request.ownerName || t('property_caretaker_label')}
                  </Text>
                  <Text style={styles.contactRole}>{t('property_contact')}</Text>
                </View>
              </View>
              <View style={styles.contactActions}>
                <TouchableOpacity
                  style={styles.circleBtn}
                  onPress={handleCall}
                  activeOpacity={0.8}
                >
                  <Ionicons name="call" size={14} color="#6D28D9" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.circleBtn, styles.whatsappBtn]}
                  onPress={handleWhatsApp}
                  activeOpacity={0.8}
                >
                  <Ionicons name="logo-whatsapp" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};
