import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";

interface OwnerAccountSettingsSectionProps {
  t: (key: string) => string;
  tenantsCount: number;
  navigation: any;
  setShowSettingsModal: (visible: boolean) => void;
}

interface ActionItemRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
  label: string;
  subtitle?: string;
  badgeText?: string;
  onPress: () => void;
  showDivider?: boolean;
}

const ActionItemRow: React.FC<ActionItemRowProps> = ({
  icon,
  iconColor,
  iconBg,
  label,
  subtitle,
  badgeText,
  onPress,
  showDivider = true,
}) => (
  <>
    <TouchableOpacity
      style={styles.actionRow}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={styles.actionLeft}>
        <View style={[styles.actionIconBox, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <View style={styles.actionTextCol}>
          <View style={styles.actionLabelRow}>
            <Text style={styles.actionLabel}>{label}</Text>
            {Boolean(badgeText) && (
              <View style={styles.actionBadge}>
                <Text style={styles.actionBadgeText}>{badgeText}</Text>
              </View>
            )}
          </View>
          {Boolean(subtitle) && (
            <Text style={styles.actionSubLabel} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      <Feather name="chevron-right" size={20} color="#CBD5E1" />
    </TouchableOpacity>
    {showDivider && <View style={styles.actionDivider} />}
  </>
);

export const OwnerAccountSettingsSection: React.FC<OwnerAccountSettingsSectionProps> = ({
  t,
  tenantsCount,
  navigation,
  setShowSettingsModal,
}) => {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>
        {t("account_actions") || "Account Actions"}
      </Text>

      <View style={styles.actionsCard}>
        <ActionItemRow
          icon="people-outline"
          iconColor="#059669"
          iconBg="#ECFDF5"
          label={t("tenant_details") || "Tenant Details"}
          badgeText={`${tenantsCount} ${tenantsCount === 1 ? t("tenant_role") : t("tenants")}`}
          subtitle={t("tenant_details_sub") || "View all tenants & download Aadhaar"}
          onPress={() => navigation.navigate("OwnerTenantDetails")}
        />

        <ActionItemRow
          icon="megaphone-outline"
          iconColor="#2563EB"
          iconBg="#EFF6FF"
          label={t("announcement") || "Announcement"}
          subtitle={t("announcement_sub") || "Send updates & notices to tenants"}
          onPress={() => navigation.navigate("OwnerAnnouncement")}
        />

        <ActionItemRow
          icon="calendar-outline"
          iconColor="#7C3AED"
          iconBg="#F3E8FF"
          label={t("advance_booking_requests") || "Advance Booking Requests"}
          onPress={() => navigation.navigate("OwnerAdvanceBookingRequests")}
        />

        <ActionItemRow
          icon="exit-outline"
          iconColor="#D97706"
          iconBg="#FEF3C7"
          label={t("vacate_requests") || "Vacate Requests"}
          onPress={() => navigation.navigate("OwnerVacateRequests")}
        />

        <ActionItemRow
          icon="settings-outline"
          iconColor="#4F46E5"
          iconBg="#EEF2FF"
          label={t("settings") || "Settings"}
          subtitle="Switch account, language, support, delete & logout"
          onPress={() => setShowSettingsModal(true)}
          showDivider={false}
        />
      </View>
    </View>
  );
};

export default OwnerAccountSettingsSection;
