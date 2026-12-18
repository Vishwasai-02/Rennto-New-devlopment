import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { useLanguage } from '../../../utils/LanguageContext';

export type TenantTabType = 'Home' | 'Stay' | 'ServiceDesk' | 'Profile' | 'Issues' | 'Payments';

export interface TenantBottomNavProps {
  activeTab?: TenantTabType;
  onTabPress?: (tab: TenantTabType) => void;
}

interface TabItemConfig {
  key: TenantTabType;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  routes: string[];
}

const TAB_CONFIGS: TabItemConfig[] = [
  {
    key: 'Home',
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
    routes: ['TenantHome', 'TenantDashboard', 'TenantHomeMain'],
  },
  {
    key: 'Stay',
    label: 'Stay',
    activeIcon: 'bed',
    inactiveIcon: 'bed-outline',
    routes: ['Stay', 'TenantStay'],
  },
  {
    key: 'ServiceDesk',
    label: 'Service Desk',
    activeIcon: 'alert-circle',
    inactiveIcon: 'alert-circle-outline',
    routes: ['ServiceDesk', 'TenantServiceDesk', 'TenantIssues', 'Maintenance', 'TenantComplaints'],
  },
  {
    key: 'Profile',
    label: 'Profile',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
    routes: ['TenantProfile', 'Profile'],
  },
];

export function TenantBottomNav({ activeTab, onTabPress }: TenantBottomNavProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();

  const getTabLabel = (key: TenantTabType, defaultLabel: string) => {
    switch (key) {
      case 'Home': {
        const val = t('tab_home');
        return val && val !== 'tab_home' ? val : defaultLabel;
      }
      case 'Stay': {
        const val = t('tab_stay');
        return val && val !== 'tab_stay' ? val : 'Stay';
      }
      case 'ServiceDesk': {
        const val = t('tab_service_desk');
        return val && val !== 'tab_service_desk' ? val : 'Service Desk';
      }
      case 'Issues': {
        const val = t('tab_service_desk') || t('tab_issues');
        return val && val !== 'tab_issues' ? val : 'Service Desk';
      }
      case 'Profile': {
        const val = t('tab_profile');
        return val && val !== 'tab_profile' ? val : defaultLabel;
      }
      default:
        return defaultLabel;
    }
  };

  // Determine active tab automatically from current route if not explicitly passed
  const currentRouteName = useNavigationState((state) => {
    if (!state) return undefined;
    const route = state.routes[state.index];
    return route?.name;
  });

  const resolvedActiveTab: TenantTabType =
    activeTab ||
    TAB_CONFIGS.find((tab) => currentRouteName && tab.routes.includes(currentRouteName))?.key ||
    'Home';

  const handlePress = (tab: TabItemConfig) => {
    if (onTabPress) {
      onTabPress(tab.key);
      return;
    }

    if (resolvedActiveTab === tab.key) {
      return; // Already on this tab
    }

    const primaryRoute = tab.routes[0];
    if (navigation?.navigate) {
      navigation.navigate(primaryRoute);
    }
  };

  return (
    <View
      style={[
        styles.bottomTabBar,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          height: 60 + Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View style={styles.tabBarInner}>
        {TAB_CONFIGS.map((tab) => {
          const isFocused = resolvedActiveTab === tab.key;
          const displayLabel = getTabLabel(tab.key, tab.label);

          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => handlePress(tab)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={displayLabel}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={isFocused ? tab.activeIcon : tab.inactiveIcon}
                size={24}
                color={isFocused ? '#6D28D9' : '#6B7280'}
              />
              <Text
                style={[
                  styles.tabLabel,
                  isFocused && styles.tabLabelActive,
                  { color: isFocused ? '#6D28D9' : '#6B7280' },
                ]}
                numberOfLines={1}
              >
                {displayLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomTabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tabBarInner: {
    flexDirection: 'row',
    height: 60,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
});

export default TenantBottomNav;
