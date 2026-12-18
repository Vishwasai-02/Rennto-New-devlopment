import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styles, { COLORS } from '../OwnerPaymentsScreen.styles';

interface PartialPaymentData {
  paidAmount: number;
  remainingBalance: number;
  remainingDueDate: string;
  remainingDueDateDisplay: string;
  tenantNote: string;
}

interface OwnerRemainingBalanceModalsProps {
  // Online Partial Payment Modal
  showPartialPaymentModal: boolean;
  setShowPartialPaymentModal: (show: boolean) => void;
  selectedProof: any;
  partialPaymentData: PartialPaymentData;
  setPartialPaymentData: (data: PartialPaymentData) => void;
  isEditMode: boolean;
  setIsEditMode: (edit: boolean) => void;
  handleSetReminder: (proof: any) => void;

  // Cash Partial Payment Modal
  showCashPartialModal: boolean;
  setShowCashPartialModal: (show: boolean) => void;
  selectedTenant: any;
  cashPartialData: PartialPaymentData;
  setCashPartialData: (data: PartialPaymentData) => void;
  handleConfirmCashPartial: () => void;

  t: (key: string) => string;
}

export const OwnerRemainingBalanceModals: React.FC<OwnerRemainingBalanceModalsProps> = ({
  showPartialPaymentModal,
  setShowPartialPaymentModal,
  selectedProof,
  partialPaymentData,
  setPartialPaymentData,
  isEditMode,
  setIsEditMode,
  handleSetReminder,
  showCashPartialModal,
  setShowCashPartialModal,
  selectedTenant,
  cashPartialData,
  setCashPartialData,
  handleConfirmCashPartial,
  t,
}) => {
  return (
    <>
      {/* Partial Payment Modal */}
      <Modal visible={showPartialPaymentModal} transparent animationType="slide" onRequestClose={() => setShowPartialPaymentModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.partialModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Partial Payment Approval</Text>
              <TouchableOpacity onPress={() => setShowPartialPaymentModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.tenantSummary}>
                <View style={[styles.tenantAvatar, { backgroundColor: COLORS.primaryBlue }]}>
                  <Text style={styles.tenantAvatarText}>{selectedProof?.name?.charAt(0) || 'T'}</Text>
                </View>
                <View style={styles.tenantInfo}>
                  <Text style={styles.tenantName}>{selectedProof?.name}</Text>
                  <Text style={styles.tenantRoom}>{selectedProof?.room}</Text>
                </View>
                <Text style={styles.totalAmount}>₹{selectedProof?.amount?.toLocaleString()}</Text>
              </View>

              <View style={styles.modernPaymentSection}>
                <View style={styles.editAmountCard}>
                  <Text style={styles.editAmountLabel}>{t('Paid Amount') || 'Paid Amount'}</Text>
                  <View style={styles.editAmountRow}>
                    <Text style={styles.currencySymbol}>₹</Text>
                    {isEditMode ? (
                      <TextInput
                        style={styles.editAmountInput}
                        value={partialPaymentData.paidAmount.toString()}
                        onChangeText={(text) => {
                          const paid = parseFloat(text) || 0;
                          setPartialPaymentData({
                            ...partialPaymentData,
                            paidAmount: paid,
                            remainingBalance: (selectedProof?.amount || 0) - paid,
                          });
                        }}
                        keyboardType="numeric"
                        autoFocus
                        onBlur={() => setIsEditMode(false)}
                      />
                    ) : (
                      <Text style={styles.editAmountValue}>{partialPaymentData.paidAmount.toLocaleString()}</Text>
                    )}
                    <TouchableOpacity onPress={() => setIsEditMode(!isEditMode)} style={styles.modernEditBtn}>
                      <Ionicons name={isEditMode ? 'checkmark' : 'pencil'} size={20} color={isEditMode ? '#16A34A' : COLORS.primaryBlue} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.remainingInfoRow}>
                  <View style={styles.remainingInfoCard}>
                    <Text style={styles.remainingInfoLabel}>{t('Remaining Balance') || 'Remaining Balance'}</Text>
                    <Text style={styles.remainingInfoValueDanger}>₹{partialPaymentData.remainingBalance.toLocaleString()}</Text>
                  </View>
                  <View style={styles.remainingInfoCard}>
                    <Text style={styles.remainingInfoLabel}>{t('Due Date') || 'Due Date'}</Text>
                    <Text style={styles.remainingInfoValue}>{partialPaymentData.remainingDueDateDisplay}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.noteSection}>
                <Text style={styles.noteLabel}>Tenant Note</Text>
                <Text style={styles.noteText}>{partialPaymentData.tenantNote || 'No notes provided'}</Text>
              </View>

              <TouchableOpacity style={styles.setReminderBtn} onPress={() => handleSetReminder(selectedProof)}>
                <Ionicons name="alarm-outline" size={18} color="#FFF" />
                <Text style={styles.setReminderText}>Set Reminder</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Cash Partial Payment Modal */}
      <Modal visible={showCashPartialModal} transparent animationType="slide" onRequestClose={() => setShowCashPartialModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.partialModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cash Partial Payment</Text>
              <TouchableOpacity onPress={() => setShowCashPartialModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.tenantSummary}>
                <View style={[styles.tenantAvatar, { backgroundColor: COLORS.primaryBlue }]}>
                  <Text style={styles.tenantAvatarText}>{selectedTenant?.name?.charAt(0) || 'T'}</Text>
                </View>
                <View style={styles.tenantInfo}>
                  <Text style={styles.tenantName}>{selectedTenant?.name}</Text>
                  <Text style={styles.tenantRoom}>{selectedTenant?.room}</Text>
                </View>
                <Text style={styles.totalAmount}>₹{selectedTenant?.amount?.toLocaleString()}</Text>
              </View>

              <View style={styles.modernPaymentSection}>
                <View style={styles.editAmountCard}>
                  <Text style={styles.editAmountLabel}>{t('Paid Amount (Cash)') || 'Paid Amount (Cash)'}</Text>
                  <View style={styles.editAmountRow}>
                    <Text style={styles.currencySymbol}>₹</Text>
                    {isEditMode ? (
                      <TextInput
                        style={styles.editAmountInput}
                        value={cashPartialData.paidAmount.toString()}
                        onChangeText={(text) => {
                          const paid = parseFloat(text) || 0;
                          setCashPartialData({
                            ...cashPartialData,
                            paidAmount: paid,
                            remainingBalance: (selectedTenant?.amount || 0) - paid,
                          });
                        }}
                        keyboardType="numeric"
                        autoFocus
                        onBlur={() => setIsEditMode(false)}
                      />
                    ) : (
                      <Text style={styles.editAmountValue}>{cashPartialData.paidAmount.toLocaleString()}</Text>
                    )}
                    <TouchableOpacity onPress={() => setIsEditMode(!isEditMode)} style={styles.modernEditBtn}>
                      <Ionicons name={isEditMode ? 'checkmark' : 'pencil'} size={20} color={isEditMode ? '#16A34A' : COLORS.primaryBlue} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.remainingInfoRow}>
                  <View style={styles.remainingInfoCard}>
                    <Text style={styles.remainingInfoLabel}>{t('Remaining Balance') || 'Remaining Balance'}</Text>
                    <Text style={styles.remainingInfoValueDanger}>₹{cashPartialData.remainingBalance.toLocaleString()}</Text>
                  </View>
                  <View style={styles.remainingInfoCard}>
                    <Text style={styles.remainingInfoLabel}>{t('Due Date') || 'Due Date'}</Text>
                    <Text style={styles.remainingInfoValue}>{cashPartialData.remainingDueDateDisplay}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.noteSection}>
                <Text style={styles.noteLabel}>Tenant Note</Text>
                <Text style={styles.noteText}>{cashPartialData.tenantNote || 'No notes provided'}</Text>
              </View>

              <TouchableOpacity style={styles.setReminderBtn} onPress={handleConfirmCashPartial}>
                <Ionicons name="checkmark-circle-outline" size={18} color="#FFF" />
                <Text style={styles.setReminderText}>Confirm & Send Reminder</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default OwnerRemainingBalanceModals;
