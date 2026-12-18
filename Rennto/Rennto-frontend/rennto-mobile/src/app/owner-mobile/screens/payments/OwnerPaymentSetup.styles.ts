import { StyleSheet } from 'react-native';
import setupGateStyles from './OwnerPaymentSetupGate.styles';

const modalStyles = StyleSheet.create({
  // UPI Setup / Edit Modal
  modalContentPremium: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    paddingTop: 12,
    maxHeight: '90%',
  },
  modalHeaderPremium: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitlePremium: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: -0.5,
  },
  modalSubtitlePremium: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtnCirclePremium: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  upiModalBodyPremium: {
    padding: 24,
  },
  inputGroupPremium: {
    marginBottom: 20,
  },
  inputLabelPremium: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputContainerPremium: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 56,
  },
  inputContainerActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#FFF',
  },
  inputIconLeft: {
    marginRight: 12,
  },
  textInputPremium: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  qrGroupPremium: {
    marginBottom: 24,
  },
  premiumQrBox: {
    height: 180,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  premiumQrBoxActive: {
    borderColor: '#8B5CF6',
    borderStyle: 'solid',
  },
  premiumQrPreview: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#FFF',
  },
  qrImageLarge: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  qrOverlayPremium: {
    position: 'absolute',
    bottom: 12,
    right: 12,
  },
  qrChangeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  qrChangeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
  },
  qrPlaceholderPremium: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  qrIconWrapperPremium: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  qrTitlePremium: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
  },
  qrSubtitlePremium: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  premiumSubmitBtn: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
    height: 56,
  },
  premiumSubmitGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  premiumSubmitText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});

export const paymentSetupStyles = {
  ...modalStyles,
  ...setupGateStyles,
};

export default paymentSetupStyles;
