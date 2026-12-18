import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Keyboard, Platform } from 'react-native';
import {
  createBottomTabNavigator,
  BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { OwnerDashboardScreen } from '../screens/dashboard/OwnerDashboardScreen';
import { OwnerIssuesScreen } from '../screens/issues/OwnerIssuesScreen';
import { OwnerPaymentsScreen } from '../screens/payments/OwnerPaymentsScreen';
import { OwnerAccountScreen } from '../screens/account/OwnerAccountScreen';
import {
  OwnerAccountSwitcherModal,
  OwnerAddAccountModal,
} from '../screens/account/components/OwnerAccountModals';
import { useOwnerLiveBadges } from '../hooks/useOwnerLiveBadges';
import { formatNotificationBadge } from '../../../services/api/ownerNotificationUtils';
import { useBuilding } from '../../../context/BuildingContext';
import { useOwnerAccount } from '../../../context/OwnerAccountContext';
import { useLanguage } from '../../../utils/LanguageContext';
import styles from './OwnerTabNavigator.styles';

export type OwnerTabParamList = {
  Home: undefined;
  Issues: undefined;
  Payments: undefined;
  Account: { openAddExtraProperty?: number } | undefined;
};

const Tab = createBottomTabNavigator<OwnerTabParamList>();

interface TabItemConfig {
  name: keyof OwnerTabParamList;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}

const TAB_CONFIGS: TabItemConfig[] = [
  {
    name: 'Home',
    label: 'My Property',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  {
    name: 'Issues',
    label: 'Service Desk',
    activeIcon: 'construct',
    inactiveIcon: 'construct-outline',
  },
  {
    name: 'Payments',
    label: 'Revenue',
    activeIcon: 'card',
    inactiveIcon: 'card-outline',
  },
  {
    name: 'Account',
    label: 'Account',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
];

function FixedBottomTabBar({
  state,
  descriptors,
  navigation,
  onLongPressAccount,
}: BottomTabBarProps & { onLongPressAccount?: () => void }) {
  const insets = useSafeAreaInsets();
  const { totalServiceDeskCount } = useOwnerLiveBadges({ enableLiveSync: true });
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

  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <View
      style={[
        styles.bottomTabBar,
        {
          paddingBottom: bottomPad,
          paddingLeft: Math.max(insets.left, 0),
          paddingRight: Math.max(insets.right, 0),
          minHeight: 54 + bottomPad,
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

          const onLongPress = () => {
            if (tab.name !== 'Account') return;
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
            if (onLongPressAccount) {
              onLongPressAccount();
            } else {
              navigation.navigate('Account', { openAddExtraProperty: Date.now() });
            }
          };

          const showIssuesBadge = tab.name === 'Issues' && totalServiceDeskCount > 0;
          const tabKey =
            tab.name === 'Home'
              ? 'my_property'
              : tab.name === 'Issues'
              ? 'service_desk'
              : tab.name === 'Payments'
              ? 'revenue'
              : 'account';
          const displayLabel = t(tabKey) || t(tab.label) || tab.label;

          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tabItem}
              onPress={onPress}
              onLongPress={tab.name === 'Account' ? onLongPress : undefined}
              delayLongPress={350}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={displayLabel}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View style={styles.iconContainer}>
                <Ionicons
                  name={isFocused ? tab.activeIcon : tab.inactiveIcon}
                  size={20}
                  color={isFocused ? '#6C2BD9' : '#64748B'}
                />
                {showIssuesBadge && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {formatNotificationBadge(totalServiceDeskCount)}
                    </Text>
                  </View>
                )}
              </View>

              <Text
                style={[
                  styles.tabLabel,
                  isFocused ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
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

export function OwnerTabNavigator() {
  const rootNavigation = useNavigation<any>();
  const { t } = useLanguage();
  const { property, refreshBuildingData } = useBuilding();
  const { accounts, selectedAccount, loadAccounts, switchAccount } = useOwnerAccount();
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleOpenSwitcherFromTab = async () => {
    await loadAccounts(true);
    setShowAccountSwitcher(true);
  };

  return (
    <>
      <Tab.Navigator
        tabBar={(props) => (
          <FixedBottomTabBar
            {...props}
            onLongPressAccount={handleOpenSwitcherFromTab}
          />
        )}
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
        }}
        initialRouteName="Home"
      >
        <Tab.Screen name="Home" component={OwnerDashboardScreen as any} options={{ title: 'My Property' }} />
        <Tab.Screen name="Issues" component={OwnerIssuesScreen as any} options={{ title: 'Service Desk' }} />
        <Tab.Screen name="Payments" component={OwnerPaymentsScreen as any} options={{ title: 'Revenue' }} />
        <Tab.Screen name="Account" component={OwnerAccountScreen as any} options={{ title: 'Account' }} />
      </Tab.Navigator>

      <OwnerAccountSwitcherModal
        visible={showAccountSwitcher}
        onClose={() => setShowAccountSwitcher(false)}
        accounts={accounts}
        selectedAccount={selectedAccount}
        switchAccount={switchAccount}
        onAccountSwitched={async () => {
          await loadAccounts(true);
          await refreshBuildingData();
          rootNavigation.navigate('OwnerDashboard', { screen: 'Home' });
        }}
        editableOwner={{
          name: property?.ownerName || selectedAccount?.owner_name || selectedAccount?.name || 'Owner',
          phone: selectedAccount?.phone || property?.ownerPhone || '',
          propertyName: property?.name || selectedAccount?.property_name || '',
        }}
        navigation={rootNavigation}
        setShowAddAccountModal={setShowAddAccountModal}
        t={t}
      />

      <OwnerAddAccountModal
        visible={showAddAccountModal}
        onClose={() => setShowAddAccountModal(false)}
        navigation={rootNavigation}
        editableOwner={{
          name: property?.ownerName || selectedAccount?.owner_name || selectedAccount?.name || 'Owner',
          phone: selectedAccount?.phone || property?.ownerPhone || '',
          propertyName: property?.name || selectedAccount?.property_name || '',
        }}
        onPropertyLoggedIn={async () => {
          await loadAccounts(true);
          await refreshBuildingData();
        }}
        t={t}
      />
    </>
  );
}

export default OwnerTabNavigator;
