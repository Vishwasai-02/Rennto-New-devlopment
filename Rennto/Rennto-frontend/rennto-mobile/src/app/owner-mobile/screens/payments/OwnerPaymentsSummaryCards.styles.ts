import { StyleSheet } from 'react-native';

export const summaryCardsStyles = StyleSheet.create({
  // Action Required Verification Alert
  premiumVerificationAlert: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 18,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
    overflow: 'hidden',
  },
  verificationGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
  },
  alertContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  alertIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  alertText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 1,
  },
  alertActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  alertActionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // 3-Column Summary Cards Row
  summaryCards: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
    justifyContent: 'space-between',
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 11,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    justifyContent: 'space-between',
    minHeight: 104,
  },

  // Blue Card - Total Tenants
  summaryCardBlue: {
    borderColor: '#EEF2FF',
  },
  summaryCardActiveBlue: {
    borderColor: '#8B5CF6',
    backgroundColor: '#FAF5FF',
    shadowColor: '#8B5CF6',
    shadowOpacity: 0.12,
  },

  // Green Card - Total Collected
  summaryCardGreen: {
    borderColor: '#ECFDF5',
  },
  summaryCardActiveGreen: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
    shadowColor: '#10B981',
    shadowOpacity: 0.12,
  },

  // Orange Card - Total Pending
  summaryCardOrange: {
    borderColor: '#FFFBEB',
  },
  summaryCardActiveOrange: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.12,
  },

  // Icon badges
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryIconActiveBlue: {
    backgroundColor: '#EDE9FE',
  },
  summaryIconActiveGreen: {
    backgroundColor: '#D1FAE5',
  },
  summaryIconActiveOrange: {
    backgroundColor: '#FEF3C7',
  },

  // Typography
  summaryLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  summaryLabelActiveBlue: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  summaryLabelActiveGreen: {
    color: '#059669',
    fontWeight: '700',
  },
  summaryLabelActiveOrange: {
    color: '#D97706',
    fontWeight: '700',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  summarySubtext: {
    fontSize: 10,
    fontWeight: '500',
    color: '#94A3B8',
  },
});

export default summaryCardsStyles;

