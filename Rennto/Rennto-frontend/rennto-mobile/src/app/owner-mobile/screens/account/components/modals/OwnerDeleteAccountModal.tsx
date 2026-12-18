import React from "react";
import { View, Text, TouchableOpacity, Modal, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "../../OwnerAccountScreen.styles";

export interface OwnerDeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmDelete: () => Promise<void> | void;
  deleting: boolean;
  t: (key: string) => string;
}

export const OwnerDeleteAccountModal: React.FC<OwnerDeleteAccountModalProps> = ({
  visible,
  onClose,
  onConfirmDelete,
  deleting,
  t,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.deleteDialogBackdrop}>
        <View style={styles.deleteDialogCard}>
          <View style={styles.deleteDialogHeader}>
            <View style={styles.deleteDialogIconWrap}>
              <Ionicons name="warning-outline" size={22} color="#DC2626" />
            </View>
            <Text style={styles.deleteDialogTitle}>
              {t("delete_account")}
            </Text>
          </View>

          <Text style={styles.deleteDialogMessage}>
            {t("owner_delete_account_confirm_desc")}
          </Text>

          <View style={styles.deleteDialogActions}>
            <TouchableOpacity
              style={styles.deleteDialogCancelBtn}
              onPress={onClose}
              disabled={deleting}
              activeOpacity={0.75}
            >
              <Text style={styles.deleteDialogCancelText}>
                {t("cancel").toUpperCase()}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.deleteDialogConfirmBtn, deleting && { opacity: 0.7 }]}
              onPress={onConfirmDelete}
              disabled={deleting}
              activeOpacity={0.8}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.deleteDialogConfirmText}>{t("delete").toUpperCase()}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default OwnerDeleteAccountModal;
