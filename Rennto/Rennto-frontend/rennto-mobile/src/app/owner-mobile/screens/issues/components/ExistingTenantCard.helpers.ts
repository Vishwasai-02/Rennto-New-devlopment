import { Ionicons } from '@expo/vector-icons';
import { TenantRequestStatus } from '../../../../../context/TenantRequestsContext';

export const TYPE_CONFIG: Record<
  string,
  {
    bg: string;
    text: string;
    border: string;
    icon: keyof typeof Ionicons.glyphMap;
    badgeLabel: string;
  }
> = {
  'Existing Resident': {
    bg: '#EDE9FE',
    text: '#6D28D9',
    border: '#7C3AED',
    icon: 'home-outline',
    badgeLabel: 'Existing Resident',
  },
  'Existing Tenant': {
    bg: '#EDE9FE',
    text: '#6D28D9',
    border: '#7C3AED',
    icon: 'home-outline',
    badgeLabel: 'Existing Resident',
  },
  'Room Change': {
    bg: '#EDE9FE',
    text: '#6D28D9',
    border: '#7C3AED',
    icon: 'bed-outline',
    badgeLabel: 'Room Change',
  },
  'Tenant Shifting': {
    bg: '#E0F2FE',
    text: '#0284C7',
    border: '#0284C7',
    icon: 'business-outline',
    badgeLabel: 'Tenant Shifting',
  },
  'Vacate Hostel': {
    bg: '#FFE4E6',
    text: '#E11D48',
    border: '#E11D48',
    icon: 'exit-outline',
    badgeLabel: 'Vacate Hostel',
  },
  Vacate: {
    bg: '#FFE4E6',
    text: '#E11D48',
    border: '#E11D48',
    icon: 'exit-outline',
    badgeLabel: 'Vacate Hostel',
  },
  'Floor Change': {
    bg: '#FEF3C7',
    text: '#D97706',
    border: '#D97706',
    icon: 'layers-outline',
    badgeLabel: 'Floor Change',
  },
  'Bed Change': {
    bg: '#FEF3C7',
    text: '#D97706',
    border: '#D97706',
    icon: 'bed-outline',
    badgeLabel: 'Bed Change',
  },
};

export const STATUS_THEMES: Record<
  TenantRequestStatus,
  { bg: string; text: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  Pending: { bg: '#FEF3C7', text: '#D97706', icon: 'hourglass-outline' },
  Approved: { bg: '#DCFCE7', text: '#16A34A', icon: 'checkmark-circle-outline' },
  Rejected: { bg: '#FEE2E2', text: '#DC2626', icon: 'close-circle-outline' },
};
