import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import styles from './TenantProfileScreen.styles';

export interface TenantProfileAccountActionsProps {
  t: (key: string) => string;
  onOpenPaymentHistory: () => void;
  onOpenStayHistory: () => void;
  onOpenRequestHistory: () => void;
  onOpenScheduledVisits: () => void;
  onOpenSettings: () => void;
}

export const TenantProfileAccountActions: React.FC<TenantProfileAccountActionsProps> = ({
  t,
  onOpenPaymentHistory,
  onOpenStayHistory,
  onOpenRequestHistory,
  onOpenScheduledVisits,
  onOpenSettings,
}) => {
  const rows: {
    key: string;
    icon: React.ComponentProps<typeof Feather>['name'];
    iconColor: string;
    iconBg: string;
    label: string;
    onPress: () => void;
  }[] = [
    {
      key: 'payment_history',
      icon: 'credit-card',
      iconColor: '#6D28D9',
      iconBg: '#F3E8FF',
      label: t('payment_history') || 'Payment History',
      onPress: onOpenPaymentHistory,
    },
    {
      key: 'stay_history',
      icon: 'home',
      iconColor: '#D97706',
      iconBg: '#FEF3C7',
      label: t('stay_history') || 'Stay History',
      onPress: onOpenStayHistory,
    },
    {
      key: 'request_history',
      icon: 'file-text',
      iconColor: '#3B82F6',
      iconBg: '#EFF6FF',
      label: t('request_history') || 'Request History',
      onPress: onOpenRequestHistory,
    },
    {
      key: 'scheduled_visits',
      icon: 'calendar',
      iconColor: '#059669',
      iconBg: '#ECFDF5',
      label: t('scheduled_visits') || 'Scheduled Visits 📅',
      onPress: onOpenScheduledVisits,
    },
    {
      key: 'settings',
      icon: 'settings',
      iconColor: '#4F46E5',
      iconBg: '#EEF2FF',
      label: t('settings') || 'Settings',
      onPress: onOpenSettings,
    },
  ];

  return (
    <>
      <Text style={[styles.sectionTitle, { marginTop: 26 }]}>
        {t('account_actions') || 'Account Actions'}
      </Text>
      <View style={styles.actionsCard}>
        {rows.map((row, index) => (
          <React.Fragment key={row.key}>
            {index > 0 && <View style={styles.divider} />}
            <TouchableOpacity
              style={styles.actionRow}
              activeOpacity={0.7}
              onPress={row.onPress}
            >
              <View style={styles.actionLeft}>
                <View style={[styles.actionIconBox, { backgroundColor: row.iconBg }]}>
                  <Feather name={row.icon} size={20} color={row.iconColor} />
                </View>
                <Text style={styles.actionLabel}>{row.label}</Text>
              </View>
              <Feather name="chevron-right" size={20} color="#CBD5E1" />
            </TouchableOpacity>
          </React.Fragment>
        ))}
      </View>
    </>
  );
};
