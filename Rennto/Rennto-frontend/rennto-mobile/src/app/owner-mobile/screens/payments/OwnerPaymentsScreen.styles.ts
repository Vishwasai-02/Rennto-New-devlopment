import { StyleSheet, Dimensions } from 'react-native';
import { COLORS } from './OwnerPayments.constants';
import headerStyles from './OwnerPaymentsHeader.styles';
import summaryCardsStyles from './OwnerPaymentsSummaryCards.styles';
import paymentModalsStyles from './OwnerPaymentModals.styles';
import reminderModalsStyles from './OwnerReminderModals.styles';
import verificationModalsStyles from './OwnerPaymentVerificationModals.styles';
import paymentSetupStyles from './OwnerPaymentSetup.styles';
import paymentsCardStyles from './OwnerPaymentsCard.styles';
import calendarModalStyles from './OwnerPaymentsCalendarModal.styles';
import financialSummaryStyles from './OwnerFinancialSummary.styles';
import paymentHistorySectionStyles from './OwnerPaymentHistorySection.styles';

export const { width, height } = Dimensions.get('window');
export { COLORS };

const screenStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#6C2BD9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  bodyContainer: {
    backgroundColor: '#F8FAFC',
    flex: 1,
    minHeight: 900,
    paddingTop: 12,
  },

  // Setup Prompt Banner (fallback)
  setupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  setupBannerTextWrap: {
    flex: 1,
    marginLeft: 10,
  },
  setupBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  setupBannerSubtitle: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 1,
  },
  setupBannerBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  setupBannerBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6C2BD9',
  },

  // List Header
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 6,
    marginBottom: 12,
  },
  // Section Tab Switcher (Tenant Payments vs Payment History)
  viewToggleContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
    marginTop: 4,
  },
  viewToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 11,
    gap: 6,
  },
  viewToggleBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  viewToggleText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  viewToggleTextActive: {
    color: '#6D28D9',
    fontWeight: '800',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  listCountBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  listCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },

  // Tenant List
  tenantList: {
    paddingHorizontal: 16,
    gap: 12,
  },

  // Unified Tenant Card Styles
  tenantCardUnified: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderUnified: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tenantNameUnified: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  roomTextUnified: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadgeUnified: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  statusTextUnified: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardBodyUnified: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  infoColUnified: {
    flex: 1,
  },
  infoLabelUnified: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 2,
  },
  infoValueUnified: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  cardActionsUnified: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  actionBtnUnified: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  actionBtnTextUnified: {
    fontSize: 12,
    fontWeight: '700',
  },
});

export const styles: Record<string, any> = {
  ...screenStyles,
  ...headerStyles,
  ...summaryCardsStyles,
  ...financialSummaryStyles,
  ...paymentHistorySectionStyles,
  ...paymentModalsStyles,
  ...reminderModalsStyles,
  ...verificationModalsStyles,
  ...paymentSetupStyles,
  ...paymentsCardStyles,
  ...calendarModalStyles,
};

export default styles;
