import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import styles from '../OwnerPaymentsScreen.styles';

interface OwnerReminderSectionProps {
  setShowPendingModal: (show: boolean) => void;
  t: (key: string) => string;
}

export const OwnerReminderSection: React.FC<OwnerReminderSectionProps> = ({
  setShowPendingModal,
  t,
}) => {
  return (
    <View style={styles.reminderSection}>
      <View style={styles.reminderContent}>
        <View style={styles.reminderText}>
          <Text style={styles.reminderTitle}>{t('Stay on top of payments') || 'Stay on top of your payments'}</Text>
          <Text style={styles.reminderSubtitle}>{t('Send reminders pending') || 'Send reminders to tenants with pending payments.'}</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.reminderBtn} onPress={() => setShowPendingModal(true)}>
        <Text style={styles.reminderBtnText}>{t('Send reminder all') || 'Send Reminder to All'}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default OwnerReminderSection;
