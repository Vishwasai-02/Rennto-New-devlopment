import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Keyboard, Platform } from 'react-native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

import {
  TenantHomeScreen,
  HostelDetailsScreen,
  ScheduleVisitScreen,
  SelectRoomBedScreen,
  HostelsScreen,
  ApartmentsScreen,
  CommercialScreen,
} from '../screens/home';
import { TenantVisitHistoryScreen } from '../screens/visits';
import { TenantStayScreen } from '../screens/stay';
import { TenantServiceDeskScreen } from '../screens/service-desk';
import { TenantNotificationsScreen } from '../screens/notifications';
import TenantProfileScreen from '../../../features/users/screens/TenantProfileScreen';
import { tenantApi } from '../../../services/api/tenantApi';
import { offloadDataUriToCache, safeSetItem } from '../../../services/storage/asyncStorageSafe';
import { tokenStorage } from '../../../services/storage/tokenStorage';
import { useLanguage } from '../../../utils/LanguageContext';
import styles from './TenantTabNavigator.styles';

export type TenantTabParamList = {
  Home: undefined;
  Stay: undefined;
  ServiceDesk: undefined;
  Profile: undefined;
};

export type TenantHomeStackParamList = {
  TenantHomeMain: undefined;
  HostelDetails: { property?: any } | undefined;
  Hostels: { properties?: any } | undefined;
  Apartments: { property?: any; properties?: any } | undefined;
  Commercial: { property?: any; properties?: any } | undefined;
  ScheduleVisit: { property?: any } | undefined;
  SelectRoomBed: { property?: any; selectedSharing?: string; isAcSelected?: boolean } | undefined;
  TenantVisitHistory: undefined;
  TenantNotifications: undefined;
  Notifications: undefined;
};

const Tab = createBottomTabNavigator<TenantTabParamList>();
const HomeStack = createNativeStackNavigator<TenantHomeStackParamList>();

export function TenantHomeStackNavigator() {
  return (
    <HomeStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        animationDuration: 240,
      }}
      initialRouteName="TenantHomeMain"
    >
      <HomeStack.Screen name="TenantHomeMain" component={TenantHomeScreen} />
      <HomeStack.Screen
        name="HostelDetails"
        component={HostelDetailsScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="Hostels"
        component={HostelsScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="Apartments"
        component={ApartmentsScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="Commercial"
        component={CommercialScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="ScheduleVisit"
        component={ScheduleVisitScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="SelectRoomBed"
        component={SelectRoomBedScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="TenantVisitHistory"
        component={TenantVisitHistoryScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="TenantNotifications"
        component={TenantNotificationsScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
      <HomeStack.Screen
        name="Notifications"
        component={TenantNotificationsScreen as any}
        options={{ animation: 'fade', animationDuration: 240 }}
      />
    </HomeStack.Navigator>
  );
}

interface TabItemConfig {
  name: keyof TenantTabParamList;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}

const TAB_CONFIGS: TabItemConfig[] = [
  {
    name: 'Home',
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  {
    name: 'Stay',
    label: 'Stay',
    activeIcon: 'bed',
    inactiveIcon: 'bed-outline',
  },
  {
    name: 'ServiceDesk',
    label: 'Service Desk',
    activeIcon: 'construct',
    inactiveIcon: 'construct-outline',
  },
  {
    name: 'Profile',
    label: 'Profile',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
];

function FixedBottomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  const getTabLabel = (name: string, fallback: string) => {
    switch (name) {
      case 'Home': {
        const val = t('tab_home');
        return val && val !== 'tab_home' ? val : 'Home';
      }
      case 'Stay': {
        const val = t('tab_stay');
        return val && val !== 'tab_stay' ? val : 'Stay';
      }
      case 'ServiceDesk': {
        const val = t('tab_service_desk');
        return val && val !== 'tab_service_desk' ? val : 'Service Desk';
      }
      case 'Profile': {
        const val = t('tab_profile');
        return val && val !== 'tab_profile' ? val : 'Profile';
      }
      default:
        return fallback;
    }
  };

  return (
    <View
      style={[
        styles.bottomTabBar,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          paddingLeft: Math.max(insets.left, 0),
          paddingRight: Math.max(insets.right, 0),
          minHeight: 58 + Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View style={styles.tabBarInner}>
        {TAB_CONFIGS.map((tab, index) => {
          const isFocused = state.index === index;
          const route = state.routes[index];

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tabItem}
              onPress={onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={tab.label}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={isFocused ? tab.activeIcon : tab.inactiveIcon}
                size={24}
                color={isFocused ? '#6D28D9' : '#6B7280'}
              />
              <Text
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {getTabLabel(tab.name, tab.label)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export function TenantTabNavigator() {
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await tokenStorage.getAccessToken('TENANT');
        const activeRole = await tokenStorage.getActiveRole();
        if (active && token && activeRole === 'TENANT') {
          const res = await tenantApi.getProfile();
          const data = res?.data?.data;
          if (active && data) {
            const resolvedName = (data.fullName || data.name || '').trim();
            const resolvedPhone = data.mobileNumber || data.phone || '';
            if (resolvedName && resolvedName.toLowerCase() !== 'tenant' && resolvedName.toLowerCase() !== 'registered tenant') {
              await AsyncStorage.setItem('tenantName', resolvedName).catch(() => {});
            }
            if (resolvedPhone) {
              await AsyncStorage.setItem('tenantPhone', resolvedPhone).catch(() => {});
            }
            const safeProfile = data.profileImage
              ? {
                  ...data,
                  profileImage: await offloadDataUriToCache(data.profileImage, 'tenant_profile'),
                }
              : data;
            await safeSetItem('@tenant_profile_data', JSON.stringify(safeProfile), { optional: true });
          }
        }
      } catch {
        // 401/expired session is handled centrally by apiClient -> onAuthExpired
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Tab.Navigator
      tabBar={(props) => <FixedBottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="Home"
    >
      <Tab.Screen name="Home" component={TenantHomeStackNavigator} options={{ title: 'Home' }} />
      <Tab.Screen name="Stay" component={TenantStayScreen} options={{ title: 'Stay' }} />
      <Tab.Screen name="ServiceDesk" component={TenantServiceDeskScreen} options={{ title: 'Service Desk' }} />
      <Tab.Screen name="Profile" component={TenantProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default TenantTabNavigator;
