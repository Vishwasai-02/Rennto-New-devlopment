import { Ionicons } from '@expo/vector-icons';
import { TabType } from '../types';

export const TAB_ICONS: Record<TabType, keyof typeof Ionicons.glyphMap> = {
  Home: 'home',
  Issues: 'alert-circle',
  Payments: 'card',
  Profile: 'person',
};

export const TAB_INACTIVE_ICONS: Record<TabType, keyof typeof Ionicons.glyphMap> = {
  Home: 'home-outline',
  Issues: 'alert-circle-outline',
  Payments: 'card-outline',
  Profile: 'person-outline',
};

export const TAB_ITEMS: Array<{ key: TabType; label: string }> = [
  { key: 'Home', label: 'Home' },
  { key: 'Issues', label: 'Issues' },
  { key: 'Payments', label: 'Payments' },
  { key: 'Profile', label: 'Profile' },
];

export const TAB_NAV_ROUTES: Partial<Record<TabType, string>> = {
  Home: 'TenantHome',
  Issues: 'Maintenance',
  Payments: 'TenantPayments',
  Profile: 'Profile',
};

