import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './HostelBottomNav.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

export interface HostelBottomNavProps {
  activeTab?: string;
  onTabPress?: (tab: string) => void;
}

export function HostelBottomNav({
  activeTab = 'Home',
  onTabPress,
}: HostelBottomNavProps) {
  const { t } = useLanguage();
  const tabs = [
    { name: 'Home', label: t('home'), icon: 'home' as const, inactiveIcon: 'home-outline' as const },
    { name: 'Issues', label: t('issues'), icon: 'alert-circle' as const, inactiveIcon: 'alert-circle-outline' as const },
    { name: 'Payments', label: t('payments'), icon: 'card' as const, inactiveIcon: 'card-outline' as const },
    { name: 'Profile', label: t('profile'), icon: 'person' as const, inactiveIcon: 'person-outline' as const },
  ];

  return (
    <View style={s.bottomNavBar}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.name;
        return (
          <TouchableOpacity
            key={tab.name}
            style={s.bottomNavItem}
            onPress={() => onTabPress && onTabPress(tab.name)}
          >
            <Ionicons
              name={isActive ? tab.icon : tab.inactiveIcon}
              size={22}
              color={isActive ? '#7C3AED' : '#9CA3AF'}
            />
            <Text
              style={[
                s.bottomNavLabel,
                isActive && { color: '#7C3AED', fontWeight: '800' },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default HostelBottomNav;
