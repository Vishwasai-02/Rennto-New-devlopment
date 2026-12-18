import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styles from '../TenantPaymentScreen.styles';
import { PaymentReminder } from '../hooks/useTenantPayment';

interface TenantPaymentReminderCardProps {
  t: (k: string) => string;
  paymentReminder: PaymentReminder;
  onPress: () => void;
}

export const TenantPaymentReminderCard: React.FC<TenantPaymentReminderCardProps> = ({
  t,
  paymentReminder,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.actionRequestCard}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View
        style={[
          styles.actionIconCircle,
          {
            backgroundColor:
              paymentReminder.type === 'rejection'
                ? '#EF4444'
                : paymentReminder.type === 'success'
                ? '#10B981'
                : '#6366F1',
          },
        ]}
      >
        <Ionicons
          name={
            paymentReminder.type === 'rejection'
              ? 'alert-circle'
              : paymentReminder.type === 'success'
              ? 'checkmark-circle'
              : 'notifications'
          }
          size={24}
          color="#FFF"
        />
        <View style={styles.actionBadge} />
      </View>
      <View style={styles.actionTextContent}>
        <Text style={styles.actionTitle}>{paymentReminder.title}</Text>
        <View style={styles.actionDetailsRow}>
          {paymentReminder.pendingAmount !== undefined && (
            <View style={styles.actionDetailItem}>
              <Text style={styles.actionDetailLabel}>{t('amount') || 'Amount'}:</Text>
              <Text
                style={[
                  styles.actionDetailValue,
                  { color: paymentReminder.type === 'rejection' ? '#EF4444' : '#1E293B' },
                ]}
              >
                ₹{paymentReminder.pendingAmount.toLocaleString()}
              </Text>
            </View>
          )}
          {paymentReminder.dueDate && (
            <View style={styles.actionDetailItem}>
              <Text style={styles.actionDetailLabel}>{t('due') || 'Due'}:</Text>
              <Text style={styles.actionDetailValue}>{paymentReminder.dueDate}</Text>
            </View>
          )}
        </View>
        <Text style={styles.actionSubtitle} numberOfLines={1}>
          {paymentReminder.message}
        </Text>
      </View>
      <View style={styles.actionButton}>
        <Text style={styles.actionButtonText}>{t('view') || 'View'}</Text>
        <Ionicons name="chevron-forward" size={16} color="#6366F1" />
      </View>
    </TouchableOpacity>
  );
};

