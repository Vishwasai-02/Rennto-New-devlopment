import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OwnerNavTabKey } from '../../dashboard/domain/building.types';
import { BUILDING_COLORS } from '../../dashboard/domain/building.constants';
import { useLanguage } from '../../../../../utils/LanguageContext';

export { OwnerNavTabKey };

export interface OwnerBottomNavProps {
  activeNav: OwnerNavTabKey;
  onSelectNav: (tab: OwnerNavTabKey) => void;
}

export const OwnerBottomNav: React.FC<OwnerBottomNavProps> = ({
  activeNav,
  onSelectNav,
}) => {
  const { t } = useLanguage();
  const tabs: Array<{
    key: OwnerNavTabKey;
    label: string;
    icon: (active: boolean) => React.ReactNode;
  }> = [
    {
      key: 'Home',
      label: t('my_property'),
      icon: (active) => (
        <Ionicons
          name={active ? 'home' : 'home-outline'}
          size={19}
          color={active ? BUILDING_COLORS.primary : BUILDING_COLORS.grayText}
        />
      ),
    },
    {
      key: 'Issues',
      label: t('service_desk'),
      icon: (active) => (
        <Ionicons
          name={active ? 'construct' : 'construct-outline'}
          size={19}
          color={active ? BUILDING_COLORS.primary : BUILDING_COLORS.grayText}
        />
      ),
    },
    {
      key: 'Payments',
      label: t('revenue'),
      icon: (active) => (
        <Ionicons
          name={active ? 'card' : 'card-outline'}
          size={19}
          color={active ? BUILDING_COLORS.primary : BUILDING_COLORS.grayText}
        />
      ),
    },
    {
      key: 'Account',
      label: t('account'),
      icon: (active) => (
        <Ionicons
          name={active ? 'person' : 'person-outline'}
          size={19}
          color={active ? BUILDING_COLORS.primary : BUILDING_COLORS.grayText}
        />
      ),
    },
  ];

  return (
    <View style={navStyles.bottomNav}>
      {tabs.map((tab) => {
        const isActive =
          activeNav === tab.key ||
          (tab.key === 'Home' && (activeNav === 'Dashboard' || (activeNav as any) === 'My Property')) ||
          (tab.key === 'Issues' && (activeNav === 'Finance' || (activeNav as any) === 'Service Desk' || (activeNav as any) === 'Service Disc')) ||
          (tab.key === 'Payments' && (activeNav === 'Tenants' || (activeNav as any) === 'Revenue')) ||
          (tab.key === 'Account' && activeNav === 'More');

        return (
          <TouchableOpacity
            key={tab.key}
            style={navStyles.navItem}
            onPress={() => onSelectNav(tab.key)}
            activeOpacity={0.7}
          >
            {tab.icon(isActive)}
            <Text
              style={[
                navStyles.navLabel,
                isActive ? navStyles.navLabelActive : navStyles.navLabelInactive,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const navStyles = StyleSheet.create({
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 4,
    paddingBottom: 6,
    paddingHorizontal: 16,
    justifyContent: 'space-around',
    alignItems: 'center',
    zIndex: 900,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    minWidth: 56,
  },
  navLabel: {
    fontSize: 9.5,
    marginTop: 1,
    letterSpacing: -0.1,
  },
  navLabelActive: {
    color: BUILDING_COLORS.primary,
    fontWeight: '800',
  },
  navLabelInactive: {
    color: BUILDING_COLORS.grayText,
    fontWeight: '600',
  },
});

export default OwnerBottomNav;
