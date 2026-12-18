import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";

interface OwnerGeneralDetailsSectionProps {
  t: (key: string) => string;
  editableOwner: {
    name?: string;
    phone?: string;
    role?: string;
  };
  navigation: any;
}

export const OwnerGeneralDetailsSection: React.FC<OwnerGeneralDetailsSectionProps> = ({
  t,
  editableOwner,
  navigation,
}) => {
  const displayName = (editableOwner?.name || "Owner").replace(/_/g, " ");
  const displayPhone = editableOwner?.phone ? editableOwner.phone : "Not set";
  const localizedRole = (
    editableOwner?.role === "Hostel Owner"
      ? t("hostel_owner")
      : editableOwner?.role === "Apartment Owner"
      ? t("apartment_owner")
      : editableOwner?.role === "Commercial Owner"
      ? t("commercial_owner")
      : t(editableOwner?.role || "") || editableOwner?.role || "Property Owner"
  ).replace(/_/g, " ");

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {t("general_details") || "General Details"}
        </Text>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate("OwnerEditProfile")}
          activeOpacity={0.75}
        >
          <Feather name="edit-2" size={12} color="#6D28D9" />
          <Text style={styles.editBtnText}>{t("edit") || "Edit"}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.basicInfoCard}>
        {/* Full Name */}
        <View style={styles.infoRow}>
          <View style={[styles.infoIconBox, { backgroundColor: "#F3E8FF" }]}>
            <Feather name="user" size={18} color="#6D28D9" />
          </View>
          <View style={styles.infoTextBox}>
            <Text style={styles.infoLabel}>{t("name") || "Full Name"}</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {displayName}
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        {/* Mobile Number */}
        <View style={styles.infoRow}>
          <View style={[styles.infoIconBox, { backgroundColor: "#ECFDF5" }]}>
            <Feather name="phone" size={18} color="#059669" />
          </View>
          <View style={styles.infoTextBox}>
            <Text style={styles.infoLabel}>
              {t("mobile_number") || t("phone") || "Mobile Number"}
            </Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {displayPhone}
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        {/* Role */}
        <View style={styles.infoRow}>
          <View style={[styles.infoIconBox, { backgroundColor: "#EFF6FF" }]}>
            <Ionicons name="shield-checkmark-outline" size={19} color="#2563EB" />
          </View>
          <View style={styles.infoTextBox}>
            <Text style={styles.infoLabel}>{t("account_role") || "Role"}</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {localizedRole}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default OwnerGeneralDetailsSection;

