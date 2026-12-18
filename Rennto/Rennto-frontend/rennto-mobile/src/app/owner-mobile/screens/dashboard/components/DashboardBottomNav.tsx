import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { styles } from '../css/OwnerDashboard.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  NavHomeIcon,
  NavIssuesIcon,
  NavPaymentsIcon,
  NavAccountIcon,
} from './DashboardIcons';

export type NavKey = 'Dashboard' | 'Issues' | 'Payments' | 'Account';

interface DashboardBottomNavProps {
  activeNav: NavKey;
  onSelectNav: (key: NavKey) => void;
}

export const DashboardBottomNav: React.FC<DashboardBottomNavProps> = ({
  activeNav,
  onSelectNav,
}) => {
  const { t } = useLanguage();
  const navItems: Array<{
    key: NavKey;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    { key: 'Dashboard', label: t('my_property'), renderIcon: (a) => <NavHomeIcon active={a} /> },
    { key: 'Issues', label: t('service_desk'), renderIcon: (a) => <NavIssuesIcon active={a} /> },
    { key: 'Payments', label: t('revenue'), renderIcon: (a) => <NavPaymentsIcon active={a} /> },
    { key: 'Account', label: t('account'), renderIcon: (a) => <NavAccountIcon active={a} /> },
  ];

  return (
    <View style={styles.bottomNav}>
      {navItems.map((item) => {
        const isActive = activeNav === item.key;
        return (
          <Pressable
            key={item.key}
            onPress={() => onSelectNav(item.key)}
            style={styles.navItem}
          >
            {item.renderIcon(isActive)}
            <Text
              style={[
                styles.navLabel,
                isActive ? styles.navLabelActive : styles.navLabelInactive,
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
