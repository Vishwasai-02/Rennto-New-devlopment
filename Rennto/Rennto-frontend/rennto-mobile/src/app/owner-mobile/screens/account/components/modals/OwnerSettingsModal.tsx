import React from "react";
import { View, Text, TouchableOpacity, Modal, ScrollView } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import styles from "../../OwnerAccountScreen.styles";

export interface OwnerSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  accountsCount: number;
  onOpenSwitchAccount: () => void;
  onOpenLanguages: () => void;
  onOpenSupport: () => void;
  onOpenDeleteAccount: () => void;
  onOpenLogout: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const OwnerSettingsModal: React.FC<OwnerSettingsModalProps> = ({
  visible,
  onClose,
  accountsCount,
  onOpenSwitchAccount,
  onOpenLanguages,
  onOpenSupport,
  onOpenDeleteAccount,
  onOpenLogout,
  t,
}) => {
  const triggerAfterClose = (fn: () => void) => {
    onClose();
    setTimeout(() => {
      fn();
    }, 180);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.sheetContainer}>
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleGroup}>
              <View style={[styles.sheetIconBox, { backgroundColor: "#EEF2FF" }]}>
                <Feather name="settings" size={20} color="#4F46E5" />
              </View>
              <View>
                <Text style={styles.sheetTitle}>{t("settings")}</Text>
                <Text style={styles.sheetSubtitle}>{t("preferences_support_account")}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Feather name="x" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 4 }}>
            {/* 1. Switch Account */}
            <TouchableOpacity
              style={styles.settingOptionRow}
              activeOpacity={0.75}
              onPress={() => triggerAfterClose(onOpenSwitchAccount)}
            >
              <View style={styles.settingOptionLeft}>
                <View style={[styles.settingOptionIcon, { backgroundColor: "#F5F3FF" }]}>
                  <Ionicons name="swap-horizontal" size={20} color="#7C3AED" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingOptionTitle}>
                    {t("switch_account") || "Switch Account"}
                  </Text>
                  <Text style={styles.settingOptionSub}>
                    {accountsCount > 1
                      ? t("properties_available_count", { count: accountsCount })
                      : t("switch_between_your_properties")}
                  </Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </TouchableOpacity>

            {/* 2. Languages */}
            <TouchableOpacity
              style={styles.settingOptionRow}
              activeOpacity={0.75}
              onPress={() => triggerAfterClose(onOpenLanguages)}
            >
              <View style={styles.settingOptionLeft}>
                <View style={[styles.settingOptionIcon, { backgroundColor: "#ECFDF5" }]}>
                  <Feather name="globe" size={20} color="#10B981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingOptionTitle}>
                    {t("languages") || "Languages"}
                  </Text>
                  <Text style={styles.settingOptionSub}>
                    {t("choose_language_sub") || "Change application language"}
                  </Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </TouchableOpacity>

            {/* 3. Support */}
            <TouchableOpacity
              style={styles.settingOptionRow}
              activeOpacity={0.75}
              onPress={() => triggerAfterClose(onOpenSupport)}
            >
              <View style={styles.settingOptionLeft}>
                <View style={[styles.settingOptionIcon, { backgroundColor: "#EFF6FF" }]}>
                  <Feather name="help-circle" size={20} color="#3B82F6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingOptionTitle}>
                    {t("support") || "Support"}
                  </Text>
                  <Text style={styles.settingOptionSub}>{t("helpline_chat_assistance")}</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </TouchableOpacity>

            {/* 4. Delete Account */}
            <TouchableOpacity
              style={styles.settingOptionRow}
              activeOpacity={0.75}
              onPress={() => triggerAfterClose(onOpenDeleteAccount)}
            >
              <View style={styles.settingOptionLeft}>
                <View style={[styles.settingOptionIcon, { backgroundColor: "#FEE2E2" }]}>
                  <Feather name="trash-2" size={20} color="#EF4444" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.settingOptionTitle, { color: "#DC2626" }]}>
                    {t("delete_account") || "Delete Account"}
                  </Text>
                  <Text style={styles.settingOptionSub}>
                    {t("permanently_remove_account")}
                  </Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </TouchableOpacity>

            {/* 5. Logout */}
            <TouchableOpacity
              style={styles.settingOptionRow}
              activeOpacity={0.75}
              onPress={() => triggerAfterClose(onOpenLogout)}
            >
              <View style={styles.settingOptionLeft}>
                <View style={[styles.settingOptionIcon, { backgroundColor: "#FEF2F2" }]}>
                  <Feather name="log-out" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.settingOptionTitle, { color: "#DC2626" }]}>
                    {t("logout") || "Logout"}
                  </Text>
                  <Text style={styles.settingOptionSub}>{t("sign_out_from_this_device")}</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default OwnerSettingsModal;
