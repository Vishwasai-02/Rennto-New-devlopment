import { StyleSheet } from 'react-native';
import { COLORS } from './OwnerPayments.constants';

export const reminderModalsStyles = StyleSheet.create({
  // Pending Reminders Modal
  pendingList: {
    maxHeight: 400,
  },
  pendingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  pendingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tenantAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  tenantInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.successGreen,
  },
  pendingInfo: {
    marginLeft: 12,
  },
  pendingName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  pendingRoom: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pendingMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  pendingDue: {
    fontSize: 11,
    color: COLORS.warningOrange,
    fontWeight: '500',
    marginLeft: 4,
  },
  pendingRight: {
    alignItems: 'flex-end',
  },
  pendingAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  sendRemindBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },
  sendRemindText: {
    fontSize: 11,
    color: COLORS.primaryBlue,
    fontWeight: '600',
    marginLeft: 4,
  },
  sendAllRemindBtn: {
    backgroundColor: COLORS.primaryBlue,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  sendAllRemindText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // Message Modal
  messageModalBody: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  quickMessageContainer: {
    marginBottom: 20,
  },
  quickMessageTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  quickMessageBtn: {
    backgroundColor: '#F8FAFC',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  quickMessageText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  customMessageTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  customMessageInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
    minHeight: 100,
    marginBottom: 16,
  },
  sendMessageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryBlue,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    justifyContent: 'center',
  },
  sendMessageText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  reminderSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  reminderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reminderText: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  reminderSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  reminderBtn: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default reminderModalsStyles;
