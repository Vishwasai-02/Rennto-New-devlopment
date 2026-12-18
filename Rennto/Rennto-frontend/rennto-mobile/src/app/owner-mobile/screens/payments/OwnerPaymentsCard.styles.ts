import { StyleSheet } from 'react-native';

export const paymentsCardStyles = StyleSheet.create({
  unifiedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  unifiedCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tenantAvatarUnified: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tenantInitialUnified: {
    fontSize: 18,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  unifiedCardTitleBox: {
    justifyContent: 'center',
  },
  unifiedTenantName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  unifiedTenantRoom: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  statusBadgeUnified: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusTextUnified: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 4,
  },
  unifiedCardBody: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  infoBoxUnified: {
    flex: 1,
    alignItems: 'center',
  },
  infoLabelUnified: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  infoValueUnified: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  unifiedActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  actionBtnUnifiedMark: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionBtnUnifiedFull: {
    flex: 1,
    backgroundColor: '#22C55E',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionBtnUnifiedMsg: {
    width: 40,
    height: 40,
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnTextUnified: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  actionBtnTextUnifiedLight: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF',
  },
  unifiedActionRowSingle: {
    alignItems: 'flex-start',
  },
  viewScreenshotBtnUnified: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  viewScreenshotTextUnified: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B5CF6',
    marginLeft: 6,
  },
  summarySubtext: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
});

export default paymentsCardStyles;
