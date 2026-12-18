import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";

interface OwnerManageAccountsSectionProps {
  t: (key: string) => string;
  accounts: any[];
  selectedAccount: any;
  editableOwner: any;
  loadAccounts: () => Promise<any>;
  setShowAccountSwitcher: (visible: boolean) => void;
  setShowAddAccountModal: (visible: boolean) => void;
  navigation: any;
}

export const OwnerManageAccountsSection: React.FC<OwnerManageAccountsSectionProps> = ({
  t,
  accounts,
  selectedAccount,
  editableOwner,
  loadAccounts,
  setShowAccountSwitcher,
  setShowAddAccountModal,
  navigation,
}) => {
  return (
    <View style={styles.section}>
      <View style={styles.manageAccountsHeader}>
        <Text style={styles.sectionTitle}>{t("manage_accounts") || "Manage Accounts"}</Text>
        <TouchableOpacity
          onPress={async () => {
            await loadAccounts();
            setShowAccountSwitcher(true);
          }}
          style={styles.switchAccountPill}
        >
          <Ionicons name="swap-horizontal" size={16} color="#7C3AED" />
          <Text style={styles.switchAccountPillText}>
            {accounts.length > 1
              ? `${t("switch_account") || "Switch Account"} (${accounts.length})`
              : t("switch_account") || "Switch Account"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Single Combined Manage Accounts Card */}
      <View style={styles.combinedAccountsCard}>
        {/* Top Right: ● CURRENT PROPERTY */}
        <View style={styles.currentPropertyBadgeRow}>
          <View style={styles.currentPropertyDot} />
          <Text style={styles.currentPropertyBadgeText}>
            {t("current_property") || "CURRENT PROPERTY"}
          </Text>
        </View>

        {/* Current Active Property Row */}
        <View style={styles.propertyRow}>
          <View style={styles.propertyImageContainer}>
            {editableOwner.propertyImage || selectedAccount?.property_image ? (
              <Image
                source={{ uri: editableOwner.propertyImage || selectedAccount?.property_image }}
                style={styles.propertyImageFull}
              />
            ) : (
              <Ionicons name="business" size={28} color="#7C3AED" />
            )}
          </View>

          <View style={styles.propertyDetails}>
            <Text style={styles.propertyNameText} numberOfLines={1}>
              {editableOwner.propertyName ||
                selectedAccount?.property_name ||
                selectedAccount?.name ||
                "Property Name"}
            </Text>

            <View style={styles.propertyLocationRow}>
              <Ionicons
                name="location-sharp"
                size={14}
                color="#6B7280"
                style={styles.iconMarginRight}
              />
              <Text style={styles.propertyLocationText} numberOfLines={1}>
                {editableOwner.location ||
                  selectedAccount?.location ||
                  selectedAccount?.area ||
                  "Location not set"}
              </Text>
            </View>

            <View style={styles.propertyOwnerRoleRow}>
              <Ionicons
                name="person-outline"
                size={13}
                color="#7C3AED"
                style={styles.iconMarginRight}
              />
              <Text style={styles.propertyOwnerRoleText} numberOfLines={1}>
                {editableOwner.role ||
                  (selectedAccount?.property_type
                    ? `${selectedAccount.property_type.charAt(0).toUpperCase() + selectedAccount.property_type.slice(1)} Owner`
                    : "Property Owner")}
              </Text>
            </View>
          </View>
        </View>

        {/* Add Another Property Action Row */}
        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.addPropertyRow, { marginTop: 14 }]}
          onPress={async () => {
            if (!editableOwner || !editableOwner.phone) {
              navigation.navigate("OwnerRegistration", { isAddingAccount: false });
            } else {
              await loadAccounts();
              setShowAddAccountModal(true);
            }
          }}
        >
          <View style={styles.addPropertyIconBox}>
            <Ionicons name="person-add-outline" size={24} color="#7C3AED" />
          </View>

          <View style={styles.propertyDetails}>
            <Text style={styles.addPropertyTitle}>
              {t("add_another_Property") || "Add Another Property"}
            </Text>
            <Text style={styles.addPropertySubtitle}>
              {t("login_with_different") || "Login with Different Account"}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={22} color="#7C3AED" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default OwnerManageAccountsSection;
