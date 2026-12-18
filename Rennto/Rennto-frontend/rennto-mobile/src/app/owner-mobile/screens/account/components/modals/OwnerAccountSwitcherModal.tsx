import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "../../OwnerAccountScreen.styles";

export interface OwnerAccountSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
  accounts: any[];
  selectedAccount: any;
  switchAccount: (id: string) => Promise<{ success: boolean; error?: string }>;
  onAccountSwitched: () => Promise<void>;
  editableOwner: any;
  navigation: any;
  setShowAddAccountModal: (visible: boolean) => void;
  t: (key: string) => string;
}

export const OwnerAccountSwitcherModal: React.FC<OwnerAccountSwitcherModalProps> = ({
  visible,
  onClose,
  accounts,
  selectedAccount,
  switchAccount,
  onAccountSwitched,
  editableOwner,
  navigation,
  setShowAddAccountModal,
  t,
}) => {
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.bottomSheetContainer}>
          <View style={styles.bottomSheetHeader}>
            <View style={styles.dragHandle} />
            <Text style={styles.bottomSheetTitle}>
              {t("switch_account") || "Switch Account"}
            </Text>
            <Text style={{ fontSize: 12.5, color: "#64748B", marginTop: 4 }}>
              {accounts.length === 0
                ? "No active property accounts found"
                : accounts.length > 1
                  ? `${accounts.length} logged-in accounts`
                  : "Select or add a property account"}
            </Text>
          </View>

          <ScrollView contentContainerStyle={styles.bottomSheetList} style={styles.bottomSheetScrollView}>
            {accounts.length === 0 && (
              <View style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 16 }}>
                <Ionicons name="business-outline" size={36} color="#94A3B8" />
                <Text style={{ fontSize: 15, fontWeight: "700", color: "#334155", marginTop: 10 }}>
                  No Active Accounts
                </Text>
                <Text style={{ fontSize: 13, color: "#64748B", textAlign: "center", marginTop: 4 }}>
                  Log in to an existing property or register a new property to continue.
                </Text>
              </View>
            )}
            {accounts.map((acc) => {
              const cleanAccPhone = String(acc.phone || "").replace(/\D/g, "").slice(-10);
              const cleanSelPhone = String(selectedAccount?.phone || "").replace(/\D/g, "").slice(-10);
              const isSelected = Boolean(
                selectedAccount &&
                  (selectedAccount.id === acc.id ||
                    (cleanSelPhone &&
                      cleanAccPhone &&
                      cleanSelPhone === cleanAccPhone &&
                      !String(selectedAccount.id).startsWith("PRP-") &&
                      !String(acc.id).startsWith("PRP-")))
              );
              const isSuspended = acc.status === "suspend";
              const isPending = acc.status === "pending";
              const isDisabled = isSuspended || isPending;
              const avatarUri = acc.property_image || acc.profileImage;
              return (
                <TouchableOpacity
                  key={acc.id || cleanAccPhone}
                  style={[
                    styles.accountItem,
                    isSelected && styles.accountItemSelected,
                    isDisabled && styles.accountItemDisabled,
                  ]}
                  activeOpacity={0.75}
                  onPress={async () => {
                    switch (acc.status) {
                      case "suspend":
                        Alert.alert(
                          "Account Suspended",
                          acc.suspension_reason
                            ? `This property is suspended.\n\nReason: ${acc.suspension_reason}`
                            : "This property has been suspended by the admin.",
                          [{ text: "OK" }]
                        );
                        return;
                      case "pending":
                        Alert.alert(
                          "Approval Pending",
                          "This property registration is currently pending admin approval.",
                          [{ text: "OK" }]
                        );
                        return;
                      default:
                        break;
                    }

                    if (switchingId) return;
                    if (isSelected) {
                      onClose();
                      return;
                    }

                    try {
                      setSwitchingId(acc.id || cleanAccPhone);
                      const res = await switchAccount(acc.id);
                      if (res.success) {
                        await onAccountSwitched();
                        onClose();
                      } else {
                        Alert.alert(t("error"), res.error || t("failed_switch_account"));
                      }
                    } catch (switchErr) {
                      console.error("Account switch error:", switchErr);
                      Alert.alert(t("error"), t("failed_switch_account_retry"));
                    } finally {
                      setSwitchingId(null);
                    }
                  }}
                >
                  <View style={styles.accountAvatarBox}>
                    {avatarUri ? (
                      <Image source={{ uri: avatarUri }} style={styles.accountAvatar} />
                    ) : (
                      <View
                        style={[
                          styles.accountAvatarFallback,
                          isDisabled && styles.accountAvatarFallbackDisabled,
                        ]}
                      >
                        <Ionicons
                          name={isSuspended ? "ban" : isPending ? "time-outline" : "business"}
                          size={22}
                          color={isDisabled ? "#9CA3AF" : "#7C3AED"}
                        />
                      </View>
                    )}
                  </View>
                  <View style={styles.accountInfo}>
                    <Text
                      style={[styles.accountPropertyName, isDisabled && styles.textDisabled]}
                      numberOfLines={1}
                    >
                      {acc.property_name || "Unnamed Property"}
                    </Text>
                    <Text
                      style={[styles.accountOwnerName, isDisabled && styles.textDisabled]}
                      numberOfLines={1}
                    >
                      {acc.owner_name || acc.name || "Owner"}
                      {cleanAccPhone ? ` • +91 ${cleanAccPhone}` : ""}
                    </Text>
                    {isSuspended && (
                      <Text style={styles.accountSuspendedText}>
                        🔒 Suspended{acc.suspension_reason ? ` — ${acc.suspension_reason}` : ""}
                      </Text>
                    )}
                    {isPending && (
                      <Text style={styles.accountPendingText}>
                        ⏳ Pending Admin Approval
                      </Text>
                    )}
                  </View>
                  {!isDisabled && (
                    <View style={[styles.selectedCheckmark, { flexDirection: "row", alignItems: "center", gap: 6 }]}>
                      {switchingId === (acc.id || cleanAccPhone) ? (
                        <ActivityIndicator size="small" color="#6C2BD9" />
                      ) : (
                        <>
                          {isSelected && (
                            <View
                              style={{
                                backgroundColor: "#EDE9FE",
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 10,
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: "700", color: "#6D28D9" }}>
                                Active
                              </Text>
                            </View>
                          )}
                          <Ionicons
                            name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                            size={24}
                            color={isSelected ? "#6C2BD9" : "#CBD5E1"}
                          />
                        </>
                      )}
                    </View>
                  )}
                  {isDisabled && (
                    <View style={styles.accountLockContainer}>
                      <Ionicons name="lock-closed" size={20} color="#EF4444" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            style={styles.addAccountButton}
            onPress={() => {
              onClose();
              setTimeout(() => {
                setShowAddAccountModal(true);
              }, 100);
            }}
          >
            <View style={styles.addAccountIconBox}>
              <Ionicons name="add" size={24} color="#7C3AED" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addAccountText}>
                {t("add_extra_property") || "Add Extra Property"}
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B", marginTop: 1 }}>
                {t("login_with_different") || "Login existing property or register new"}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default OwnerAccountSwitcherModal;
