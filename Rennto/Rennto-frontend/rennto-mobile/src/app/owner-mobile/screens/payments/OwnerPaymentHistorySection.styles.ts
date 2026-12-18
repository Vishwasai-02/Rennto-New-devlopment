import { StyleSheet } from 'react-native';
import { COLORS } from './OwnerPayments.constants';

export const paymentHistorySectionStyles = StyleSheet.create({
  paymentHistorySection: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  paymentHistoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  paymentHistoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentHistoryIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentHistoryTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  paymentHistoryCountBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  paymentHistoryCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  paymentHistoryViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  paymentHistoryViewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
  },
  paymentFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  paymentFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  paymentFilterPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  paymentFilterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  paymentFilterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  paymentList: {
    gap: 10,
  },
  paymentItemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 10,
  },
  paymentItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  paymentItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  paymentMethodIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentItemTenantName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  paymentItemRoomText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  paymentItemRight: {
    alignItems: 'flex-end',
  },
  paymentItemAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#16A34A',
  },
  paymentStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
    backgroundColor: '#DCFCE7',
  },
  paymentStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#16A34A',
    letterSpacing: 0.5,
  },
  paymentItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 2,
  },
  paymentItemDate: {
    fontSize: 11,
    color: '#94A3B8',
  },
  paymentItemTxn: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  paymentProofBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paymentProofBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7C3AED',
  },
});

export default paymentHistorySectionStyles;

