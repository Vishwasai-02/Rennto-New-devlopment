import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import styles from './TenantPaymentModals.styles';

interface TenantPaymentModalsProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  paymentData: any;
  reminderModalVisible: boolean;
  paymentReminder: any;
  handleAcknowledgeReminder: () => void;
  showSuccessModal: boolean;
  lastPaymentReceipt?: any;
  handleAcknowledgeSuccess: () => void;
}

export const TenantPaymentModals: React.FC<TenantPaymentModalsProps> = ({
  t,
  paymentData,
  reminderModalVisible,
  paymentReminder,
  handleAcknowledgeReminder,
  showSuccessModal,
  lastPaymentReceipt,
  handleAcknowledgeSuccess,
}) => {
  const pd = lastPaymentReceipt?.paymentDetails || {};
  const td = lastPaymentReceipt?.tenantDetails || {};

  return (
    <>
      {/* Payment Reminder Modal */}
      <Modal visible={reminderModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.issueModalContent}>
            <LinearGradient
              colors={
                paymentReminder?.type === 'rejection'
                  ? ['#EF4444', '#DC2626']
                  : paymentReminder?.type === 'success'
                  ? ['#10B981', '#059669']
                  : ['#6366F1', '#4F46E5']
              }
              style={styles.issueHeaderGradient}
            >
              <Ionicons
                name={
                  paymentReminder?.type === 'rejection'
                    ? 'alert-circle'
                    : paymentReminder?.type === 'success'
                    ? 'checkmark-circle'
                    : 'notifications'
                }
                size={40}
                color="#FFF"
              />
            </LinearGradient>

            <View style={styles.issueBody}>
              <Text style={styles.issueModalTitle}>
                {paymentReminder?.title || t('reminder_from_owner') || 'Reminder from Owner'}
              </Text>
              <Text style={styles.issueText}>{paymentReminder?.message}</Text>

              <View style={styles.issueInfoGrid}>
                {paymentReminder?.pendingAmount !== undefined && (
                  <View style={styles.issueInfoItem}>
                    <Text style={styles.issueInfoLabel}>{t('pending_amount') || 'Pending Amount'}</Text>
                    <Text style={[styles.issueInfoValue, { color: '#EF4444' }]}>
                      ₹{paymentReminder.pendingAmount.toLocaleString()}
                    </Text>
                  </View>
                )}

                {paymentReminder?.dueDate && (
                  <View style={styles.issueInfoItem}>
                    <Text style={styles.issueInfoLabel}>{t('due_date') || 'Due Date'}</Text>
                    <Text style={styles.issueInfoValue}>{paymentReminder.dueDate}</Text>
                  </View>
                )}
              </View>

              {paymentReminder?.details && (
                <View style={styles.issueDetailsBox}>
                  <Text style={styles.issueDetailsLabel}>
                    {paymentReminder?.type === 'rejection'
                      ? t('rejection_reason') || 'Reason'
                      : t('description') || 'Note'}
                    :
                  </Text>
                  <Text style={styles.issueDetailsText}>{paymentReminder.details}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.issueCloseBtn}
                onPress={handleAcknowledgeReminder}
                activeOpacity={0.85}
              >
                <Text style={styles.issueCloseBtnText}>{t('i_understand') || 'I Understand'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Payment Success Modal with Payment & Tenant Details + Next Due Date */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.successModalContent}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark" size={54} color="#FFF" />
            </View>
            <Text style={styles.successTitle}>{t('payment_verified') || 'Payment Confirmed!'}</Text>
            <Text style={styles.successMessage}>
              {td?.propertyName || paymentData?.propertyName
                ? `${td.propertyName || paymentData.propertyName}${td.roomNumber ? ` • Room ${td.roomNumber}` : ''}`
                : 'Your payment has been recorded.'}
            </Text>

            {Boolean(pd?.transactionId || pd?.amount) && (
              <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, marginBottom: 16, gap: 6 }}>
                {Boolean(td?.tenantName) && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#64748B', fontSize: 12 }}>Tenant</Text>
                    <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>{td.tenantName}</Text>
                  </View>
                )}
                {Boolean(pd?.amount) && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#64748B', fontSize: 12 }}>Amount Paid</Text>
                    <Text style={{ color: '#16A34A', fontSize: 12, fontWeight: '700' }}>₹{Number(pd.amount).toLocaleString('en-IN')}</Text>
                  </View>
                )}
                {Boolean(pd?.transactionId) && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#64748B', fontSize: 12 }}>Transaction ID</Text>
                    <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '600' }}>{pd.transactionId}</Text>
                  </View>
                )}
                {pd?.remainingBalance !== undefined && Number(pd.remainingBalance) > 0 && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#64748B', fontSize: 12 }}>Remaining Balance</Text>
                    <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '700' }}>₹{Number(pd.remainingBalance).toLocaleString('en-IN')}</Text>
                  </View>
                )}
                {Boolean(pd?.nextDueDateDisplay) && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#64748B', fontSize: 12 }}>Next Payment Due</Text>
                    <Text style={{ color: '#4F46E5', fontSize: 12, fontWeight: '700' }}>{pd.nextDueDateDisplay}</Text>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity style={styles.successOkBtn} onPress={handleAcknowledgeSuccess} activeOpacity={0.85}>
              <Text style={styles.successOkText}>{t('awesome') || 'Done'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default TenantPaymentModals;
