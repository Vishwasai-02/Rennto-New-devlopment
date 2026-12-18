import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styles, { COLORS } from '../OwnerPaymentsScreen.styles';

interface OwnerReminderModalsProps {
  // Pending Reminders (Remind All) Modal
  showPendingModal: boolean;
  setShowPendingModal: (show: boolean) => void;
  dueTenants: any[];
  handleSendReminder: (tenantName: string, tenantPhone?: string, amount?: number | null) => void;
  handleSendReminderToAll: () => void;

  // Individual Message Modal
  showMessageModal: boolean;
  setShowMessageModal: (show: boolean) => void;
  selectedTenant: any;
  customMessage: string;
  setCustomMessage: (msg: string) => void;
  handleSendMessage: () => void;

  t: (key: string) => string;
}

export const OwnerReminderModals: React.FC<OwnerReminderModalsProps> = ({
  showPendingModal,
  setShowPendingModal,
  dueTenants,
  handleSendReminder,
  handleSendReminderToAll,
  showMessageModal,
  setShowMessageModal,
  selectedTenant,
  customMessage,
  setCustomMessage,
  handleSendMessage,
  t,
}) => {
  return (
    <>
      {/* Pending Payments Modal */}
      <Modal visible={showPendingModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowPendingModal(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t('Send reminders') || 'Send Reminders'}</Text>
                <Text style={styles.modalSubtitle}>
                  {dueTenants.length} {t('Tenants with due') || 'Tenants with due payments'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowPendingModal(false)}>
                <Ionicons name="close-circle" size={32} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.pendingList} showsVerticalScrollIndicator={false}>
              {dueTenants.map((tenant) => (
                <View key={tenant.id} style={styles.pendingItem}>
                  <View style={styles.pendingLeft}>
                    <View style={[styles.tenantAvatar, { backgroundColor: '#FEE2E2' }]}>
                      <Text style={[styles.tenantInitial, { color: COLORS.dangerRed }]}>{tenant.name.charAt(0)}</Text>
                    </View>
                    <View style={styles.pendingInfo}>
                      <Text style={styles.pendingName}>{tenant.name}</Text>
                      <Text style={styles.pendingRoom}>{tenant.room}</Text>
                      <View style={styles.pendingMeta}>
                        <Ionicons name="calendar" size={12} color={COLORS.textLight} />
                        <Text style={styles.pendingDue}>
                          {t('Due') || 'Due'}: {tenant.dueDate}, {tenant.dueTime}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.pendingRight}>
                    <Text style={styles.pendingAmount}>₹{tenant.amount.toLocaleString()}</Text>
                    <TouchableOpacity
                      style={styles.sendRemindBtn}
                      onPress={() => handleSendReminder(tenant.name, tenant.tenant_phone, tenant.amount)}
                    >
                      <Ionicons name="send-outline" size={14} color={COLORS.primaryBlue} />
                      <Text style={styles.sendRemindText}>{t('Send') || 'Send'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.sendAllRemindBtn} onPress={handleSendReminderToAll}>
              <Text style={styles.sendAllRemindText}>{t('Send reminder all') || 'Send Reminder to All'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Message Modal */}
      <Modal visible={showMessageModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowMessageModal(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t('Send message') || 'Send Message'}</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedTenant?.name} - {selectedTenant?.room}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowMessageModal(false)}>
                <Ionicons name="close-circle" size={32} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.messageModalBody}>
              <View style={styles.quickMessageContainer}>
                <Text style={styles.quickMessageTitle}>{t('Quick messages') || 'Quick Messages'}</Text>
                <TouchableOpacity
                  style={styles.quickMessageBtn}
                  onPress={() => setCustomMessage(t('Payment reminder msg') || 'Please pay your rent by the due date.')}
                >
                  <Text style={styles.quickMessageText}>{t('Payment reminder') || 'Payment Reminder'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickMessageBtn}
                  onPress={() => setCustomMessage(t('Overdue notice msg') || 'Your rent is overdue. Please pay immediately.')}
                >
                  <Text style={styles.quickMessageText}>{t('Overdue notice') || 'Overdue Notice'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickMessageBtn}
                  onPress={() => setCustomMessage(t('Payment received msg') || 'Thank you for your payment!')}
                >
                  <Text style={styles.quickMessageText}>{t('Payment received') || 'Payment Received'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.customMessageTitle}>{t('Custom message') || 'Custom Message'}</Text>
              <TextInput
                style={styles.customMessageInput}
                placeholder={t('Type message here') || 'Type your message here...'}
                placeholderTextColor={COLORS.textLight}
                value={customMessage}
                onChangeText={setCustomMessage}
                multiline
                numberOfLines={4}
              />

              <TouchableOpacity style={styles.sendMessageBtn} onPress={handleSendMessage}>
                <Ionicons name="send" size={20} color="#FFF" />
                <Text style={styles.sendMessageText}>{t('Send message') || 'Send Message'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default OwnerReminderModals;
