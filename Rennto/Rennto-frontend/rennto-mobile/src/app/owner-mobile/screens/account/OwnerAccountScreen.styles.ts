import { StyleSheet } from 'react-native';
import animationStyles from './OwnerAccountAnimations.styles';
import modalStyles from './OwnerAccountModals.styles';
import financeStyles from './OwnerAccountFinance.styles';
import cardStyles from './OwnerAccountCards.styles';

export const COLORS = {
  primaryPurple: '#6C2BD9',
  secondaryPurple: '#7C3AED',
  lightPurple: '#8B5CF6',
  background: '#F9FAFB',
  cardBg: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#64748B',
  successGreen: '#059669',
  dangerRed: '#DC2626',
};

const screenStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    backgroundColor: '#F9FAFB',
    paddingBottom: 100,
  },
  headerGradient: {
    paddingTop: 16,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileCardContainer: {
    alignItems: 'center',
  },
  profileImageWrapper: {
    position: 'relative',
    marginBottom: 15,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: 'white',
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  profileImagePlaceholderLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  profileImageLetter: {
    fontSize: 40,
    color: 'white',
    fontWeight: 'bold',
  },
  profileImageEditBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#7C3AED',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  profileNameWhite: {
    color: '#FFFFFF',
  },
  profileRole: {
    fontSize: 14,
    color: '#5B21B6',
    fontWeight: '600',
    opacity: 0.8,
  },
  profileRoleWhite: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  section: {
    marginTop: 25,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  editBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6D28D9',
  },
  basicInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: 16,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  infoIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  infoTextBox: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
});

export const styles = {
  ...screenStyles,
  ...cardStyles,
  ...animationStyles,
  ...modalStyles,
  ...financeStyles,
};

export { styles as advanceBookingStyles } from './OwnerAdvanceBookingRequestsScreen.styles';
export { styles as vacateRequestsStyles } from './OwnerVacateRequestsScreen.styles';
export { styles as expenseStyles } from './OwnerExpenseScreen.styles';
export { styles as paymentHistoryStyles } from './OwnerPaymentHistoryScreen.styles';
export { styles as editProfileStyles } from './OwnerEditProfileScreen.styles';
export { styles as tenantDetailsStyles } from './OwnerTenantDetailsScreen.styles';
export { styles as announcementStyles } from './OwnerAnnouncementScreen.styles';

export default styles;
