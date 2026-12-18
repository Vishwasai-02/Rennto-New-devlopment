import React from "react";
import { View, Text, TouchableOpacity, Modal } from "react-native";
import styles from "../../OwnerAccountScreen.styles";

export interface OwnerLogoutModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmLogout: () => Promise<void> | void;
  hasOtherAccounts?: boolean;
  activeAccountLabel?: string;
  t: (key: string) => string;
}

export const OwnerLogoutModal: React.FC<OwnerLogoutModalProps> = ({
  visible,
  onClose,
  onConfirmLogout,
  hasOtherAccounts = false,
  activeAccountLabel,
  t,
}) => {
  const message = hasOtherAccounts
    ? `Are you sure you want to logout from ${activeAccountLabel || "this account"}? You will be switched to your next logged-in account.`
    : t("logout_confirm") || "Are you sure you want to logout?";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogBackdrop}>
        <View style={styles.dialogCard}>
          <Text style={styles.dialogTitle}>{t("logout") || "Logout"}</Text>
          <Text style={styles.dialogMessage}>
            {message}
          </Text>

          <View style={styles.dialogActions}>
            <TouchableOpacity style={styles.dialogBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.dialogCancelText}>{t("cancel") || "CANCEL"}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dialogBtn}
              onPress={onConfirmLogout}
              activeOpacity={0.75}
            >
              <Text style={styles.dialogLogoutText}>{t("logout") || "LOGOUT"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default OwnerLogoutModal;
