import React, { memo } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPaymentDueDate } from '../../dashboard/components/TenantDetailsModal';
import { getAvatarColor } from '../../dashboard/domain/building.constants';
import {
  EnrichedTenant,
  formatAadhaarDigits,
  isTenantRecordBlocked,
  isTenantRecordVacated,
  resolveAadhaarBackUri,
  resolveAadhaarFrontUri,
  resolveAadhaarNumber,
} from '../hooks/aadhaarDownloadUtils';
import { styles } from '../OwnerTenantDetailsScreen.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeFloorText,
  localizeRoomText,
  localizeBedText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

interface TenantDetailsCardProps {
  tenant: EnrichedTenant;
  isRevealed: boolean;
  isDownloading: boolean;
  downloadLabel: string;
  onToggleReveal: (tenantId: string) => void;
  onOpenModal: (tenant: EnrichedTenant) => void;
  onOpenPaymentHistory: (tenant: EnrichedTenant) => void;
  onOpenVacateModal: (tenant: EnrichedTenant) => void;
  onDownload: (tenant: EnrichedTenant) => void;
}

export const TenantDetailsCard = memo(function TenantDetailsCard({
  tenant,
  isRevealed,
  isDownloading,
  downloadLabel,
  onToggleReveal,
  onOpenModal,
  onOpenPaymentHistory,
  onOpenVacateModal,
  onDownload,
}: TenantDetailsCardProps) {
  const { t } = useLanguage();
  const isVacated = isTenantRecordVacated(tenant);
  const isBlocked = !isVacated && isTenantRecordBlocked(tenant);
  const avatarBg = isVacated ? '#475569' : isBlocked ? '#DC2626' : getAvatarColor(tenant.name);
  const aadhaarNum = resolveAadhaarNumber(tenant);
  const aadhaarFrontUri = resolveAadhaarFrontUri(tenant);
  const aadhaarBackUri = resolveAadhaarBackUri(tenant);
  const hasAnyAadhaar = Boolean(aadhaarNum || aadhaarFrontUri || aadhaarBackUri);
  const paymentCount = Array.isArray(tenant.paymentHistory) ? tenant.paymentHistory.length : 0;
  const totalPaidAmt = Number(tenant.totalPaid || 0);
  const hasVacateSchedule = Boolean(tenant.vacatedDate || tenant.vacatedTime || isVacated);
  const roomAcDisplay =
    String(tenant.roomAcType || '').trim().toUpperCase() === 'AC' || tenant.isAc
      ? 'AC'
      : 'Non-AC';
  const sharingDisplay = tenant.sharing || '1 Sharing';
  const checkInDateTimeDisplay =
    [tenant.checkIn, tenant.checkInTime].filter(Boolean).join(' • ') || t('not_available');
  const vacatedDateTimeDisplay =
    [tenant.vacatedDate, tenant.vacatedTime].filter(Boolean).join(' • ') || t('not_available');

  const infoMetrics: {
    key: string;
    label: string;
    value: string;
    color?: string;
    editableVacate?: boolean;
  }[] = [
    { key: 'phone', label: t('phone_number_label'), value: tenant.phone || t('not_available') },
    {
      key: 'rent',
      label: t('monthly_rent'),
      value: `₹${String(tenant.rent || '0').replace(/^[₹\s]+/, '') || '0'}`,
      color: '#15803D',
    },
    {
      key: 'roomType',
      label: t('room_type_label'),
      value: localizeSharingText(roomAcDisplay, t),
      color: roomAcDisplay === 'AC' ? '#0284C7' : '#475569',
    },
    {
      key: 'sharing',
      label: t('room_sharing_label'),
      value: localizeSharingText(sharingDisplay, t),
    },
    {
      key: 'checkIn',
      label: t('check_in_date_time_label'),
      value: checkInDateTimeDisplay,
    },
    ...(hasVacateSchedule
      ? [
          {
            key: 'vacated',
            label: t('vacated_date_time_label'),
            value: vacatedDateTimeDisplay,
            color: '#B45309',
            editableVacate: true,
          },
        ]
      : [
          {
            key: 'due',
            label: t('payment_due'),
            value: formatPaymentDueDate(tenant),
            color: '#D97706',
          },
        ]),
    ...(totalPaidAmt > 0
      ? [
          {
            key: 'paid',
            label: t('total_paid_label'),
            value: `₹${totalPaidAmt.toLocaleString('en-IN')}`,
            color: '#059669',
          },
        ]
      : []),
  ];

  const aadhaarStatusLabel =
    aadhaarFrontUri && aadhaarBackUri
      ? t('front_and_back_uploaded')
      : aadhaarFrontUri || aadhaarBackUri
      ? t('uploaded')
      : aadhaarNum
      ? t('id_verified_badge')
      : t('pending');
  const aadhaarDisplayValue = aadhaarNum
    ? formatAadhaarDigits(aadhaarNum, isRevealed)
    : aadhaarFrontUri || aadhaarBackUri
    ? t('aadhaar_image_attached')
    : t('not_uploaded_yet');

  const localizedFloor = localizeFloorText(tenant.floorLabel || '', t);
  const localizedRoom = localizeRoomText(String(tenant.roomLabel || ''), t);
  const localizedBed = localizeBedText(String(tenant.bed || ''), t);

  const badgeBg = isVacated ? '#F1F5F9' : isBlocked ? '#FEE2E2' : '#DCFCE7';
  const badgeColor = isVacated ? '#475569' : isBlocked ? '#DC2626' : '#15803D';
  const badgeText = isVacated ? t('vacated_label') : isBlocked ? t('blocked') : t('active');

  return (
    <View style={[styles.tenantCard, isBlocked && styles.tenantCardBlocked]}>
      {/* Top Row */}
      <View style={styles.cardTopRow}>
        <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
          <Text style={styles.avatarText}>
            {(tenant.name || 'T').trim().charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.tenantIdentity}>
          <View style={styles.nameRow}>
            <Text style={styles.tenantName} numberOfLines={1}>
              {tenant.name}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
              <Text style={[styles.statusBadgeText, { color: badgeColor }]}>
                {badgeText}
              </Text>
            </View>
          </View>
          <Text style={styles.locationSub} numberOfLines={1}>
            {localizedFloor} • {localizedRoom} • {localizedBed}
          </Text>
        </View>

        {Boolean(tenant.phone) && (
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => Linking.openURL(`tel:${tenant.phone}`).catch(() => {})}
            activeOpacity={0.75}
            accessibilityLabel={`${t('call')} ${tenant.name}`}
          >
            <Ionicons name="call" size={17} color="#16A34A" />
          </TouchableOpacity>
        )}
      </View>

      {/* Tenant Info Grid */}
      <View style={styles.detailsGrid}>
        {infoMetrics.map((metric) => (
          <View key={metric.key} style={styles.detailCell}>
            <Text style={styles.detailLabel}>{metric.label}</Text>
            {metric.editableVacate ? (
              <TouchableOpacity
                onPress={() => onOpenVacateModal(tenant)}
                activeOpacity={0.7}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}
              >
                <Text
                  style={[styles.detailValue, { marginTop: 0, flexShrink: 1 }, metric.color ? { color: metric.color } : null]}
                >
                  {metric.value}
                </Text>
                <Ionicons name="create-outline" size={14} color="#B45309" />
              </TouchableOpacity>
            ) : (
              <Text style={[styles.detailValue, metric.color ? { color: metric.color } : null]}>
                {metric.value}
              </Text>
            )}
          </View>
        ))}
      </View>

      {/* Aadhaar Status Box */}
      <View style={styles.aadhaarBox}>
        <View style={styles.aadhaarLeft}>
          <View style={styles.aadhaarIconBox}>
            <Ionicons name="card-outline" size={18} color="#6D28D9" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aadhaarTitle}>{t('aadhaar_card')}</Text>
            <Text style={styles.aadhaarValue} numberOfLines={1}>
              {aadhaarDisplayValue}
            </Text>
          </View>
          {Boolean(aadhaarNum) && (
            <TouchableOpacity
              onPress={() => onToggleReveal(tenant.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={isRevealed ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color="#64748B"
              />
            </TouchableOpacity>
          )}
        </View>

        <View
          style={[
            styles.aadhaarStatusPill,
            { backgroundColor: hasAnyAadhaar ? '#DCFCE7' : '#FEF3C7', marginLeft: 8 },
          ]}
        >
          <Text
            style={[
              styles.aadhaarStatusText,
              { color: hasAnyAadhaar ? '#15803D' : '#B45309' },
            ]}
          >
            {aadhaarStatusLabel}
          </Text>
        </View>
      </View>

      {/* Action Buttons Row 1: Aadhaar Preview & Download */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => onOpenModal(tenant)}
          activeOpacity={0.75}
        >
          <Ionicons name="id-card-outline" size={16} color="#6D28D9" />
          <Text style={styles.secondaryBtnText} numberOfLines={1}>
            {hasAnyAadhaar ? t('preview_aadhaar_docs_btn') : t('add_aadhaar')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.downloadBtn}
          onPress={() => onDownload(tenant)}
          disabled={isDownloading}
          activeOpacity={0.8}
        >
          {isDownloading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="download-outline" size={16} color="#FFFFFF" />
              <Text style={styles.downloadBtnText} numberOfLines={1}>{downloadLabel}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Action Buttons Row 2: Payment History & Record Vacate */}
      <View style={[styles.actionsRow, { marginTop: 8 }]}>
        <TouchableOpacity
          style={[
            styles.secondaryBtn,
            { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
          ]}
          onPress={() => onOpenPaymentHistory(tenant)}
          activeOpacity={0.75}
        >
          <Ionicons name="receipt-outline" size={15} color="#059669" />
          <Text style={[styles.secondaryBtnText, { color: '#059669' }]} numberOfLines={1}>
            {t('payment_history_count_btn', { count: paymentCount })}
          </Text>
        </TouchableOpacity>

        {!hasVacateSchedule && (
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
            ]}
            onPress={() => onOpenVacateModal(tenant)}
            activeOpacity={0.75}
          >
            <Ionicons name="log-out-outline" size={15} color="#B45309" />
            <Text style={[styles.secondaryBtnText, { color: '#B45309' }]} numberOfLines={1}>
              {t('mark_vacated_btn')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});

