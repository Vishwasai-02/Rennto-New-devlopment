import { StyleSheet } from 'react-native';

export const financeStyles = StyleSheet.create({
  financialSection: {
    position: 'relative',
    overflow: 'visible',
  },
  financeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  financeCard: {
    flex: 0.48,
    padding: 16,
    borderRadius: 20,
  },
  financeHeader: {
    marginBottom: 12,
  },
  financeIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  financeIconWhite: {
    backgroundColor: 'white',
  },
  financEmptyText: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 24,
    fontSize: 14,
  },
  financeTitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
    fontWeight: '600',
  },
  financeValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  profitCard: {
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 2,
  },
  profitContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profitLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  profitLabelPositive: {
    color: '#065F46',
  },
  profitLabelNegative: {
    color: '#991B1B',
  },
  profitValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  profitValuePositive: {
    color: '#059669',
  },
  profitValueNegative: {
    color: '#DC2626',
  },
  profitGrowthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profitGrowthText: {
    fontSize: 12,
    fontWeight: '700',
  },
  profitGrowthTextPositive: {
    color: '#059669',
  },
  profitGrowthTextNegative: {
    color: '#DC2626',
  },
  profitIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profitIconBgPositive: {
    backgroundColor: 'rgba(5, 150, 105, 0.1)',
  },
  profitIconBgNegative: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
  },
});

export default financeStyles;
