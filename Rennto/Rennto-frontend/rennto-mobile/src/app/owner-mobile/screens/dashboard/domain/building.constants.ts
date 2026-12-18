export const BUILDING_COLORS = {
  primary: '#6C2BD9',
  primaryLight: '#8B5CF6',
  primaryBg: '#F5F3FF',
  purpleBorder: '#CBBCE4',
  success: '#22C55E',
  successLight: 'rgba(34, 197, 94, 0.1)',
  successBg: '#F0FDF4',
  error: '#EF4444',
  errorLight: 'rgba(239, 68, 68, 0.1)',
  errorBg: '#FEF2F2',
  warning: '#F59E0B',
  warningLight: 'rgba(245, 158, 11, 0.15)',
  darkText: '#1F2937',
  grayText: '#6B7280',
  lightGray: '#9CA3AF',
  cardBg: '#FFFFFF',
  screenBg: '#F8F8FC',
  border: '#EEF2F6',
};

// Object mapping for Room Status badges
export const ROOM_STATUS_CONFIG = {
  vacant: {
    label: 'Vacant',
    bg: 'rgba(239, 68, 68, 0.1)',
    textColor: '#EF4444',
    dotColor: '#EF4444',
    sublabel: 'Available for rent',
  },
  partial: {
    label: 'Partial',
    bg: 'rgba(245, 158, 11, 0.15)',
    textColor: '#D97706',
    dotColor: '#F59E0B',
    sublabel: 'Partially Occupied',
  },
  occupied: {
    label: 'Occupied',
    bg: 'rgba(34, 197, 94, 0.1)',
    textColor: '#22C55E',
    dotColor: '#22C55E',
    sublabel: 'Paid',
  },
} as const;

// Object mapping for Avatar colors by first letter
export const AVATAR_COLORS_MAP: Record<string, string> = {
  A: '#3B82F6', B: '#10B981', C: '#EF4444', D: '#F59E0B', E: '#8B5CF6',
  F: '#EC4899', G: '#06B6D4', H: '#F97316', I: '#14B8A6', J: '#6366F1',
  K: '#34D399', L: '#FB7185', M: '#60A5FA', N: '#F472B6', O: '#A78BFA',
  P: '#34D399', Q: '#F59E0B', R: '#6C2BD9', S: '#3B82F6', T: '#F43F5E',
  U: '#0EA5E9', V: '#8B5CF6', W: '#10B981', X: '#EF4444', Y: '#F59E0B',
  Z: '#6C2BD9',
};

export const getAvatarColor = (name: string): string => {
  const firstLetter = (name || 'A').charAt(0).toUpperCase();
  return AVATAR_COLORS_MAP[firstLetter] || '#6C2BD9';
};
