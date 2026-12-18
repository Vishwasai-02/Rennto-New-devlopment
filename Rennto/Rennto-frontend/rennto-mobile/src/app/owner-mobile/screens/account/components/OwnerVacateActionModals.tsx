import React from "react";
import { View, Text, Modal, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "../../../../../utils/LanguageContext";
import styles from "../OwnerVacateRequestsScreen.styles";

interface OwnerVacateActionModalsProps {
  approveModalVisible: boolean;
  setApproveModalVisible: (v: boolean) => void;
  declineModalVisible: boolean;
  setDeclineModalVisible: (v: boolean) => void;
  actionLoading: boolean;
  selectedReq: any;
  handleApproveConfirm: () => void;
  handleDeclineConfirm: () => void;
}

export const OwnerVacateActionModals: React.FC<OwnerVacateActionModalsProps> = ({
  approveModalVisible,
  setApproveModalVisible,
  declineModalVisible,
  setDeclineModalVisible,
  actionLoading,
  selectedReq,
  handleApproveConfirm,
  handleDeclineConfirm,
}) => {
  const { t } = useLanguage();
  const tenantName = selectedReq?.tenant_name || selectedReq?.tenant?.name || t('tenant_role');

  return (
    <>
      {/* APPROVE CONFIRMATION MODAL */}
      <Modal
        visible={approveModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!actionLoading) setApproveModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={[styles.modalIconCircle, { backgroundColor: "#FEF2F2" }]}>
              <Ionicons name="alert-circle-outline" size={32} color="#EF4444" />
            </View>

            <Text style={styles.modalTitle}>{t('remove_tenant')}</Text>

            <Text style={styles.modalMessage}>
              {t('remove_tenant_confirm_msg')}
            </Text>

            <View style={styles.modalHighlightBox}>
              <Text style={styles.modalHighlightLabel}>{t('tenant_colon')}</Text>
              <Text style={styles.modalHighlightValue}>{tenantName}</Text>
            </View>

            <Text style={styles.modalSubMessage}>
              {t('confirm_rent_dues_settled')}
            </Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancelBtn]}
                disabled={actionLoading}
                onPress={() => setApproveModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.modalConfirmBtn]}
                disabled={actionLoading}
                onPress={handleApproveConfirm}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalConfirmBtnText}>{t('confirm_btn')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* DECLINE CONFIRMATION MODAL */}
      <Modal
        visible={declineModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!actionLoading) setDeclineModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={[styles.modalIconCircle, { backgroundColor: "#FFFBEB" }]}>
              <Ionicons name="close-circle-outline" size={32} color="#D97706" />
            </View>

            <Text style={styles.modalTitle}>{t('decline_vacate_request')}</Text>

            <Text style={styles.modalMessage}>
              {t('decline_vacate_confirm_msg')}
            </Text>

            <View style={styles.modalHighlightBox}>
              <Text style={styles.modalHighlightLabel}>{t('tenant_colon')}</Text>
              <Text style={styles.modalHighlightValue}>{tenantName}</Text>
            </View>

            <Text style={styles.modalSubMessage}>
              {t('tenant_remains_active_msg')}
            </Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancelBtn]}
                disabled={actionLoading}
                onPress={() => setDeclineModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: "#DC2626" }]}
                disabled={actionLoading}
                onPress={handleDeclineConfirm}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalConfirmBtnText}>{t('decline')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default OwnerVacateActionModals;
