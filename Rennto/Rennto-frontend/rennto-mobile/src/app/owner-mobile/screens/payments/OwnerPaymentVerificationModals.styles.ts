import { StyleSheet, Dimensions } from 'react-native';
import { COLORS } from './OwnerPayments.constants';

const { width, height } = Dimensions.get('window');

export const verificationModalsStyles = StyleSheet.create({
  // Reject Modal
  rejectModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '70%',
  },
  rejectLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  rejectInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1E293B',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  rejectConfirmBtn: {
    backgroundColor: '#EF4444',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  rejectConfirmText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },

  // Partial Payment Modal
  partialModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '85%',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tenantSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  tenantAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tenantInfo: {
    flex: 1,
  },
  tenantName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  tenantRoom: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryBlue,
  },
  modernPaymentSection: {
    marginTop: 16,
  },
  editAmountCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    alignItems: 'center',
  },
  editAmountLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  editAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '700',
    color: '#334155',
    marginRight: 6,
  },
  editAmountValue: {
    fontSize: 40,
    fontWeight: '800',
    color: '#1E293B',
  },
  editAmountInput: {
    fontSize: 40,
    fontWeight: '800',
    color: COLORS.primaryBlue,
    minWidth: 120,
    textAlign: 'center',
    padding: 0,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryBlue,
  },
  modernEditBtn: {
    marginLeft: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remainingInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  remainingInfoCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  remainingInfoLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
    fontWeight: '600',
  },
  remainingInfoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
  },
  remainingInfoValueDanger: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DC2626',
  },
  noteSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
  },
  noteLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
  },
  noteText: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontStyle: 'italic',
  },
  setReminderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryBlue,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 12,
  },
  setReminderText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Full Screen Image Modal
  fullImageModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImageCloseBtn: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 8,
    borderRadius: 24,
  },
  fullImagePreview: {
    width: width,
    height: height,
    resizeMode: 'contain',
  },
});

export default verificationModalsStyles;
