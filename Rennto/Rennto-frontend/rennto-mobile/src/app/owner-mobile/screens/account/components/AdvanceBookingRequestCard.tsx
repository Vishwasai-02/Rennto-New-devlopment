import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLanguage } from "../../../../../utils/LanguageContext";
import styles from "../OwnerAdvanceBookingRequestsScreen.styles";

interface AdvanceBookingRequestCardProps {
  item: any;
  blockedCandidates: string[];
  actionLoading: boolean;
  onApprove: (request: any) => void;
  onDecline: (request: any) => void;
}

export function renderStatusBadge(status: string, t?: (k: any) => string) {
  const s = (status || "pending").toLowerCase();
  const tr = t || ((k: string) => k);
  switch (s) {
    case "accepted":
    case "approved":
      return (
        <View style={[styles.badge, styles.badgeAccepted]}>
          <Ionicons name="checkmark-circle" size={12} color="#16A34A" />
          <Text style={styles.badgeTextAccepted}>{tr('status_accepted')}</Text>
        </View>
      );
    case "declined":
    case "rejected":
      return (
        <View style={[styles.badge, styles.badgeDeclined]}>
          <Ionicons name="close-circle" size={12} color="#DC2626" />
          <Text style={styles.badgeTextDeclined}>{tr('status_declined')}</Text>
        </View>
      );
    case "cancelled":
      return (
        <View style={[styles.badge, styles.badgeCancelled]}>
          <Ionicons name="ban" size={12} color="#64748B" />
          <Text style={styles.badgeTextCancelled}>{tr('cancelled')}</Text>
        </View>
      );
    case "pending":
    default:
      return (
        <View style={[styles.badge, styles.badgePending]}>
          <Ionicons name="time" size={12} color="#D97706" />
          <Text style={styles.badgeTextPending}>{tr('pending')}</Text>
        </View>
      );
  }
}

export function AdvanceBookingRequestCard({
  item,
  blockedCandidates,
  actionLoading,
  onApprove,
  onDecline,
}: AdvanceBookingRequestCardProps) {
  const { t } = useLanguage();
  const isPending = (item.status || "pending").toLowerCase() === "pending";
  const targetName = item.target_property_name || item.target_hostel_name || t('target_property');
  const currentName = item.current_property_name || item.current_hostel_name || t('new_tenant');
  const tenantName = (item.tenant_name || "").trim().toLowerCase();
  const isCandidateBlocked = blockedCandidates.includes(tenantName);

  return (
    <View
      style={[
        styles.requestCard,
        isCandidateBlocked && { borderColor: '#FCA5A5', borderWidth: 1.5, backgroundColor: '#FFF5F5' },
      ]}
    >
      {/* Card Header */}
      <View style={styles.cardHeader}>
        <View style={styles.tenantInfo}>
          <View style={[styles.avatar, isCandidateBlocked && { backgroundColor: '#FEE2E2' }]}>
            <Ionicons
              name={isCandidateBlocked ? "ban" : "person"}
              size={18}
              color={isCandidateBlocked ? "#DC2626" : "#7C3AED"}
            />
          </View>
          <View style={styles.tenantTextContainer}>
            <Text style={styles.tenantName}>{item.tenant_name || t('tenant_role')}</Text>
            <Text style={styles.tenantPhone}>
              <Ionicons name="call-outline" size={11} color="#64748B" /> {item.tenant_phone || t('not_available')}
            </Text>
          </View>
        </View>
        {renderStatusBadge(item.status, t)}
      </View>

      {/* PROMINENT YOU BLOCKED THIS CANDIDATE BANNER */}
      {isCandidateBlocked && (
        <View
          style={{
            backgroundColor: '#FEE2E2',
            borderColor: '#FCA5A5',
            borderWidth: 1,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 10,
            marginHorizontal: 16,
            marginBottom: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Ionicons name="ban" size={15} color="#DC2626" />
          <Text style={{ color: '#DC2626', fontWeight: '800', fontSize: 13 }}>
            {t('you_blocked_candidate')}
          </Text>
        </View>
      )}

      {/* Property & Request Details */}
      <View style={styles.cardBody}>
        <View style={styles.detailRow}>
          <MaterialCommunityIcons name="home-city" size={16} color="#7C3AED" />
          <Text style={styles.detailLabel}>{t('requested_property_colon')}</Text>
          <Text style={styles.detailValueBold} numberOfLines={1}>{targetName}</Text>
        </View>

        {currentName && currentName !== "None (New Tenant)" && currentName !== "New Tenant" && currentName !== t('new_tenant') && (
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="home-outline" size={16} color="#64748B" />
            <Text style={styles.detailLabel}>{t('current_stay_colon')}</Text>
            <Text style={styles.detailValue} numberOfLines={1}>{currentName}</Text>
          </View>
        )}

        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={15} color="#059669" />
          <Text style={styles.detailLabel}>{t('expected_joining_colon')}</Text>
          <Text style={styles.detailValueDate}>
            {item.expected_joining_date || item.check_in_date || t('not_specified')}
          </Text>
        </View>

        {Boolean(item.requested_floor || item.requested_room || item.requested_bed) && (
          <View style={styles.detailRow}>
            <Ionicons name="bed-outline" size={15} color="#64748B" />
            <Text style={styles.detailLabel}>Room / Bed:</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {[
                item.requested_floor ? `Floor ${item.requested_floor}` : '',
                item.requested_room ? `Room ${item.requested_room}` : '',
                item.requested_bed || '',
              ]
                .filter(Boolean)
                .join(' • ')}
            </Text>
          </View>
        )}

        {item.created_at && (
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={15} color="#94A3B8" />
            <Text style={styles.detailLabel}>{t('requested_on_colon')}</Text>
            <Text style={styles.detailValueSub}>{new Date(item.created_at).toLocaleDateString()}</Text>
          </View>
        )}

        {Boolean(item.message_to_owner || item.reason) && (
          <View style={styles.messageBox}>
            <Ionicons name="chatbox-ellipses-outline" size={14} color="#7C3AED" />
            <Text style={styles.messageText}>"{item.message_to_owner || item.reason}"</Text>
          </View>
        )}
      </View>

      {/* Action Buttons for Pending Requests */}
      {isPending && (
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.declineBtn]}
            onPress={() => onDecline(item)}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
            <Text style={styles.declineBtnText}>{t('decline')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.acceptBtn,
              isCandidateBlocked && { opacity: 0.5 },
            ]}
            onPress={() => onApprove(item)}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-circle-outline" size={16} color="#FFF" />
            <Text style={styles.acceptBtnText}>{t('accept')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

