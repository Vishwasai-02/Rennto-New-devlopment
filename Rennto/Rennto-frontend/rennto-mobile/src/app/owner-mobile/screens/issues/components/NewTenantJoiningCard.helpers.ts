import { Ionicons } from '@expo/vector-icons';
import { TenantRequestStatus } from '../../../../../context/TenantRequestsContext';

export const STATUS_THEMES: Record<
  TenantRequestStatus,
  { bg: string; text: string; border: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  Pending: { bg: '#FEF3C7', text: '#D97706', border: '#F59E0B', icon: 'hourglass-outline' },
  Approved: { bg: '#DCFCE7', text: '#16A34A', border: '#22C55E', icon: 'checkmark-circle-outline' },
  Rejected: { bg: '#FEE2E2', text: '#DC2626', border: '#EF4444', icon: 'close-circle-outline' },
};

export const formatRentAmount = (rent?: string | number): string => {
  if (rent === undefined || rent === null || rent === '') {
    return '₹6,500/mo';
  }
  if (typeof rent === 'number') {
    return `₹${Math.round(rent).toLocaleString('en-IN')}/mo`;
  }
  const str = String(rent).trim();
  const cleaned = str
    .replace(/\/mo(nth)?/gi, '')
    .replace(/per\s*month/gi, '')
    .trim();

  const numericOnly = cleaned.replace(/[₹,\s]/g, '');
  const parsed = parseFloat(numericOnly);
  if (!isNaN(parsed) && parsed > 0) {
    return `₹${Math.round(parsed).toLocaleString('en-IN')}/mo`;
  }

  if (cleaned.startsWith('₹')) {
    return `${cleaned}/mo`;
  }
  return `₹${cleaned}/mo`;
};
