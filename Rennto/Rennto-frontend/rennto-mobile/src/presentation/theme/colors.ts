/**
 * Rennto Brand Design Tokens and Color System
 */
export const RENNTO_THEME = {
  // Brand Purples (from reference role screens and 3D house mark)
  PRIMARY: '#4A00E0',
  PRIMARY_LIGHT: '#8E2DE2',
  PRIMARY_DARK: '#3700B3',
  ACCENT_PURPLE: '#6A5ACD',
  LAVENDER_TINT: '#F3E8FF',
  PURPLE_PALE: '#FAF5FF',

  // Gradients
  BRAND_GRADIENT: ['#4A00E0', '#8E2DE2', '#6A5ACD'] as [string, string, ...string[]],
  HERO_GRADIENT: ['#4A00E0', '#7928CA', '#8E2DE2'] as [string, string, ...string[]],
  IMAGE_OVERLAY_GRADIENT: ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.1)', '#FFFFFF'] as [string, string, ...string[]],
  CARD_GRADIENT: ['#5F259F', '#7E22CE'] as [string, string, ...string[]],
  AUTH_LAVENDER_BASE: '#DDD6FE',
  AUTH_LAVENDER_OVERLAY: [
    'rgba(167, 139, 250, 0.36)',
    'rgba(221, 214, 254, 0.26)',
    'rgba(167, 139, 250, 0.42)',
  ] as [string, string, ...string[]],

  // Neutral & Canvas
  WHITE: '#FFFFFF',
  CANVAS: '#F8F9FA',
  SURFACE_MUTED: '#F3F4F6',
  BORDER_LIGHT: '#E5E7EB',
  BORDER_PURPLE: '#E9D5FF',

  // Typography
  TEXT_PRIMARY: '#172521',
  TEXT_SECONDARY: '#6B7280',
  TEXT_MUTED: '#9CA3AF',
  TEXT_WHITE: '#FFFFFF',
  TEXT_WHITE_MUTED: '#F3E8FF',

  // Status & Badges
  SUCCESS: '#10B981',
  SUCCESS_BG: '#ECFDF5',
  WARNING: '#F59E0B',
  WARNING_BG: '#FFFBEB',
  ERROR: '#EF4444',
  ERROR_BG: '#FEF2F2',

  // Ambient & Bubbles
  BUBBLE_PRIMARY: 'rgba(255, 255, 255, 0.18)',
  BUBBLE_SECONDARY: 'rgba(255, 255, 255, 0.14)',
  SHADOW_COLOR: '#4A00E0',
};

export default RENNTO_THEME;
