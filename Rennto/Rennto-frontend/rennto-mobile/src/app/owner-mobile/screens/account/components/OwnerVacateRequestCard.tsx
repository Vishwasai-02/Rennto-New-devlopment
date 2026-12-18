import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "../../../../../utils/LanguageContext";
import styles from "../OwnerVacateRequestsScreen.styles";

interface OwnerVacateRequestCardProps {
  item: any;
  navigation: any;
  onApprovePress: (item: any) => void;
  onDeclinePress: (item: any) => void;
}

const formatDate = (isoString?: string, fallback = "N/A") => {
  if (!isoString) return fallback;
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
};

const getStatusConfig = (status: string | undefined, t: (k: any) => string) => {
  switch ((status || "").toLowerCase()) {
    case "approved":
    case "accepted":
      return {
        label: t('approved'),
        color: "#059669",
        bg: "#D1FAE5",
        border: "#6EE7B7",
        icon: "checkmark-circle-outline" as const,
      };
    case "declined":
    case "rejected":
      return {
        label: t('status_declined'),
        color: "#DC2626",
        bg: "#FEE2E2",
        border: "#FCA5A5",
        icon: "close-circle-outline" as const,
      };
    case "pending":
    default:
      return {
        label: t('pending'),
        color: "#92400E",
        bg: "#FEF3C7",
        border: "#FCD34D",
        icon: "time-outline" as const,
      };
  }
};

export const OwnerVacateRequestCard: React.FC<OwnerVacateRequestCardProps> = ({
  item,
  navigation,
  onApprovePress,
  onDeclinePress,
}) => {
  const { t } = useLanguage();
  const status = (item.status || "Pending").toLowerCase();
  const isPending = status === "pending";
  const statusCfg = getStatusConfig(item.status, t);
  const tenantName = item.tenant_name || item.tenant?.name || t('tenant_role');
  const tenantPhone = item.tenant_phone || item.tenant?.phone || t('not_available');
  const propertyName = item.property_name || item.propertyName || t('property_label');
  const roomNumber = item.room_number || item.property?.room || item.property?.flat || t('not_available');
  const floorNumber = item.floor_number || item.property?.floor || "";
  const bedNumber = item.bed_number || item.property?.bed || null;
  const requestDate = formatDate(item.created_at, t('not_available'));

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={() =>
        navigation.navigate("VacateRequestDetailsScreen", {
          requestId: item.id,
          request: item,
        })
      }
    >
      {/* Top Row: Tenant Info & Status */}
      <View style={styles.cardHeader}>
        <View style={styles.tenantInfoRow}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person-outline" size={20} color="#7C3AED" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tenantName} numberOfLines={1}>
              {tenantName}
            </Text>
            <Text style={styles.tenantPhone}>{tenantPhone}</Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg, borderColor: statusCfg.border }]}>
          <Ionicons name={statusCfg.icon} size={12} color={statusCfg.color} style={{ marginRight: 4 }} />
          <Text style={[styles.statusBadgeText, { color: statusCfg.color }]}>
            {statusCfg.label}
          </Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Property & Stay Details Grid */}
      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>{t('property_label')}</Text>
          <Text style={styles.detailValue} numberOfLines={1}>
            {propertyName}
          </Text>
        </View>

        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>{t('room_or_flat')}</Text>
          <Text style={styles.detailValue}>
            {roomNumber} {floorNumber && floorNumber !== "N/A" ? `(${t('floor_short')} ${floorNumber})` : ""}
          </Text>
        </View>

        {Boolean(bedNumber && bedNumber !== "N/A") && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>{t('bed_label')}</Text>
            <Text style={styles.detailValue}>{bedNumber}</Text>
          </View>
        )}

        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>{t('request_date_label')}</Text>
          <Text style={styles.detailValue}>{requestDate}</Text>
        </View>

        {Boolean(item.vacatedDate || item.effectiveDate || item.vacatedTime || item.effectiveTime) && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>{t('vacated_date_time_label')}</Text>
            <Text style={styles.detailValue}>
              {[
                item.vacatedDate || item.effectiveDate,
                item.vacatedTime || item.effectiveTime,
              ]
                .filter(Boolean)
                .join(' • ')}
            </Text>
          </View>
        )}
      </View>

      {/* Remarks if any */}
      {Boolean(item.remarks) && (
        <View style={styles.remarksBox}>
          <Text style={styles.remarksText} numberOfLines={2}>
            {`"${item.remarks}"`}
          </Text>
        </View>
      )}

      {/* Action Buttons for Pending Requests */}
      {isPending && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.declineBtn]}
            activeOpacity={0.8}
            onPress={() => onDeclinePress(item)}
          >
            <Ionicons name="close-circle-outline" size={16} color="#DC2626" style={{ marginRight: 4 }} />
            <Text style={styles.declineBtnText}>{t('decline')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.approveBtn]}
            activeOpacity={0.85}
            onPress={() => onApprovePress(item)}
          >
            <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={styles.approveBtnText}>{t('approve_btn')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default OwnerVacateRequestCard;
