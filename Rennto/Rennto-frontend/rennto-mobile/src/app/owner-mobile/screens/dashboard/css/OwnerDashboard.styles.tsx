import { StyleSheet } from 'react-native';
import { modalStyles } from './Modals.styles';
import { iconStyles } from './Icons.styles';

/**
 * ============================================================================
 * OWNER DASHBOARD - CORE STYLESHEET
 * ============================================================================
 */
const baseStyles = StyleSheet.create({
  // Base Screen Layout
  safeArea: {
    flex: 1,
    backgroundColor: '#7026E3',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FD',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  contentArea: {
    flex: 1,
    paddingBottom: 8,
  },

  // Purple Hero Header
  header: {
    backgroundColor: '#7026E3',
    paddingTop: 14,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: '75%',
    gap: 6,
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  bellButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeInfo: {
    flex: 1,
  },
  welcomeGreeting: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 28,
  },
  welcomeName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
  },
  hostelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    marginTop: 10,
    gap: 7,
  },
  greenStatusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
  hostelText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarLogoImage: { width: 34, height: 30 },

  // Metrics Overview
  metricsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  metricCardActive: {
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
    shadowColor: '#7C3AED',
    shadowOpacity: 0.12,
  },
  metricIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricValue: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  metricLabel: { fontSize: 11, fontWeight: '600', color: '#64748B', marginTop: 2 },

  // Segmented Pill Toggle Switch & Edit Button
  tabToggleWrapper: {
    alignItems: 'center',
    marginVertical: 16,
    zIndex: 100,
  },
  tabToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
    zIndex: 100,
  },
  tabToggleContainer: {
    flexDirection: 'row',
    flex: 1,
    maxWidth: 240,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
    backgroundColor: '#FFFFFF',
    padding: 3,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    gap: 6,
  },
  tabButtonActive: { backgroundColor: '#EDE9FE' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#7C3AED' },
  tabTextActive: { fontWeight: '700' },

  // Edit Button Beside List View
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
    backgroundColor: '#FFFFFF',
    gap: 6,
    shadowColor: '#7C3AED',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  editButtonActive: {
    backgroundColor: '#EDE9FE',
    borderColor: '#7C3AED',
  },
  editText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7C3AED',
  },

  // Dropdown Menu
  dropdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 52,
    right: 16,
    width: 210,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#EDE9FE',
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 10,
  },
  dropdownItemTextWrap: {
    flex: 1,
  },
  dropdownItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  dropdownItemSubtitle: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 12,
  },
  dropdownAddIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownAddIconText: {
    color: '#7C3AED',
    fontSize: 16,
    fontWeight: '700',
    marginTop: -1,
  },
  dropdownRemoveIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownRemoveIconText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '700',
    marginTop: -2,
  },

  // Floor View Row & Vertical Floor Rail
  floorViewRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
  },
  floorRail: {
    width: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  floorRailScroll: {
    width: '100%',
  },
  floorRailScrollContent: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  floorBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 3,
  },
  floorBadgeActive: {
    backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  floorBadgeInactive: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  floorBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  floorBadgeTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  floorBadgeTextInactive: {
    color: '#64748B',
    fontWeight: '600',
  },
  floorCardsContainer: {
    flex: 1,
  },
  floorCardsScroll: {
    flex: 1,
  },

  // List View & Empty State
  listViewContainer: { paddingHorizontal: 16 },
  listEmptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingVertical: 46,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  listEmptyText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
  },

  // Fixed Bottom Navigation Bar
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    minWidth: 60,
  },
  navLabel: { fontSize: 11, marginTop: 2 },
  navLabelActive: { color: '#7C3AED', fontWeight: '800' },
  navLabelInactive: { color: '#64748B', fontWeight: '500' },
});

export const styles = {
  ...baseStyles,
  ...modalStyles,
  ...iconStyles,
};

export { modalStyles, iconStyles };
export default styles;