import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './TenantRequestHistoryScreen.styles';
import type { StayRequestItem } from './TenantRequestHistoryScreen';
import {
  isHostelBookingType,
  getRequestTypeLabel,
  getRequestStatusLabel,
  isExistingTenantRequest,
  getChipIcon,
} from './tenantRequestCardHelpers';
import { TenantRequestHistoryCardDetails } from './TenantRequestHistoryCardDetails';

export interface TenantRequestHistoryCardProps {
  item: StayRequestItem;
  t: (key: string) => string;
  onWithdraw: (id: string) => void;
  onOpenIdProof: (item: StayRequestItem) => void;
  onPayMoveIn: (item: StayRequestItem) => void;
  navigation: any;
}

export const TenantRequestHistoryCard: React.FC<TenantRequestHistoryCardProps> = ({
  item,
  t,
  onWithdraw,
  onOpenIdProof,
  onPayMoveIn,
  navigation,
}) => {
  const isHostelBooking = isHostelBookingType(item);
  const typeLabel = getRequestTypeLabel(item, t);
  const statusLabel = getRequestStatusLabel(item.status, t);
  const isExistingItem = isExistingTenantRequest(item);
  const isAllotted = !item.isVacated && Boolean(item.roomNumber || item.bedNumber);

  // Parse roomInfo into chips (sharing, AC, check-in, etc.)
  const chips = React.useMemo(() => {
    if (!item.roomInfo) return [];
    return item.roomInfo
      .split('•')
      .map((part) => part.trim())
      .filter(Boolean);
  }, [item.roomInfo]);

  return (
    <View key={item.id} style={styles.requestCard}>
      {/* 1. Header Row */}
      <View style={styles.cardTopRow}>
        <View style={styles.cardHeaderLeft}>
          <View
            style={[
              styles.cardIconBox,
              !isHostelBooking && {
                backgroundColor: item.type === 'Vacate' ? '#FEF2F2' : '#EFF6FF',
              },
            ]}
          >
            <Ionicons
              name={
                isHostelBooking
                  ? 'business'
                  : item.type === 'Vacate'
                  ? 'log-out-outline'
                  : 'swap-horizontal-outline'
              }
              size={18}
              color={
                isHostelBooking
                  ? '#6D28D9'
                  : item.type === 'Vacate'
                  ? '#DC2626'
                  : '#2563EB'
              }
            />
          </View>
          <View style={styles.cardTypeTag}>
            <Text style={styles.cardTypeTagText}>{typeLabel}</Text>
            <Text style={styles.cardIdSubtitle}>
              Ref #{item.id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Status Pill Badge */}
        <View
          style={[
            styles.cardStatusBadge,
            item.status === 'Approved'
              ? styles.cardStatusApproved
              : item.status === 'Rejected'
              ? styles.cardStatusRejected
              : styles.cardStatusPending,
          ]}
        >
          <Ionicons
            name={
              item.status === 'Approved'
                ? 'checkmark-circle'
                : item.status === 'Rejected'
                ? 'close-circle'
                : item.status === 'Withdrawn'
                ? 'arrow-undo'
                : 'time'
            }
            size={13}
            color={
              item.status === 'Approved'
                ? '#047857'
                : item.status === 'Rejected'
                ? '#B91C1C'
                : item.status === 'Withdrawn'
                ? '#475569'
                : '#B45309'
            }
          />
          <Text
            style={
              item.status === 'Approved'
                ? styles.cardStatusApprovedText
                : item.status === 'Rejected'
                ? styles.cardStatusRejectedText
                : styles.cardStatusPendingText
            }
          >
            {statusLabel}
          </Text>
        </View>
      </View>

      {/* 2. Property Name */}
      <Text style={styles.cardPropertyName}>{item.propertyName}</Text>

      {/* 3. Detail Chips (Sharing, AC, Check-in date) */}
      {chips.length > 0 && (
        <View style={styles.chipsContainer}>
          {chips.map((chip, idx) => (
            <View key={idx} style={styles.chip}>
              <Ionicons name={getChipIcon(chip) as any} size={12} color="#6D28D9" />
              <Text style={styles.chipText}>{chip}</Text>
            </View>
          ))}
        </View>
      )}

      {/* 4. Hostel Booking Specific Action / Status Banner */}
      {isHostelBooking && (
        <TenantRequestHistoryCardDetails
          item={item}
          isExistingItem={isExistingItem}
          isAllotted={isAllotted}
          onWithdraw={onWithdraw}
          onOpenIdProof={onOpenIdProof}
          onPayMoveIn={onPayMoveIn}
          navigation={navigation}
        />
      )}

      {/* 5. Card Footer */}
      <View style={styles.cardFooter}>
        <View style={styles.cardFooterLeft}>
          <Ionicons name="calendar-outline" size={13} color="#94A3B8" />
          <Text style={styles.cardDateText}>
            {t('submitted') || 'Submitted'} {item.submittedDate}
          </Text>
        </View>
        <View style={styles.cardIdPill}>
          <Text style={styles.cardIdText}>
            #{item.id.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default TenantRequestHistoryCard;
