import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './HostelQuickStatsGrid.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../utils/translations/domainLabels';

export interface QuickStatItem {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  label: string;
  value: string;
}

const STATS: QuickStatItem[] = [
  {
    icon: 'bed-outline',
    iconBg: '#F5F3FF',
    iconColor: '#7C3AED',
    label: 'Sharing Types',
    value: '1, 2, 3 Sharing',
  },
  {
    icon: 'restaurant-outline',
    iconBg: '#ECFDF5',
    iconColor: '#059669',
    label: 'Food Included',
    value: '3 Meals Daily',
  },
  {
    icon: 'calendar-outline',
    iconBg: '#EFF6FF',
    iconColor: '#2563EB',
    label: 'Notice Period',
    value: '15 Days',
  },
  {
    icon: 'cash-outline',
    iconBg: '#FFFBEB',
    iconColor: '#D97706',
    label: 'Security Deposit',
    value: '1 Month Rent',
  },
];

export function HostelQuickStatsGrid({
  sharingTypes = '1, 2, 3 Sharing',
  securityDeposit,
}: {
  sharingTypes?: string;
  securityDeposit?: string | number;
} = {}) {
  const { t } = useLanguage();
  const depositText = React.useMemo(() => {
    if (securityDeposit !== undefined && securityDeposit !== null && securityDeposit !== '') {
      const num = Number(securityDeposit);
      if (!isNaN(num) && num > 0) {
        return `₹${num.toLocaleString('en-IN')}`;
      }
      return String(securityDeposit);
    }
    return t('one_month_rent');
  }, [securityDeposit, t]);

  const dynamicStats: QuickStatItem[] = [
    {
      icon: 'bed-outline',
      iconBg: '#F5F3FF',
      iconColor: '#7C3AED',
      label: t('sharing_types'),
      value: localizeSharingText(sharingTypes, t),
    },
    {
      icon: 'restaurant-outline',
      iconBg: '#ECFDF5',
      iconColor: '#059669',
      label: t('food_included'),
      value: t('three_meals_daily'),
    },
    {
      icon: 'calendar-outline',
      iconBg: '#EFF6FF',
      iconColor: '#2563EB',
      label: t('notice_period'),
      value: t('days_15'),
    },
    {
      icon: 'cash-outline',
      iconBg: '#FFFBEB',
      iconColor: '#D97706',
      label: t('security_deposit'),
      value: depositText,
    },
  ];

  return (
    <View style={s.container}>
      {dynamicStats.map((stat, i) => (
        <View key={i} style={s.card}>
          <View style={[s.iconWrap, { backgroundColor: stat.iconBg }]}>
            <Ionicons name={stat.icon} size={20} color={stat.iconColor} />
          </View>
          <Text style={s.label}>{stat.label}</Text>
          <Text style={s.value}>{stat.value}</Text>
        </View>
      ))}
    </View>
  );
}

export default HostelQuickStatsGrid;
