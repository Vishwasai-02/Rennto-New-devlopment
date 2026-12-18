import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import styles, { COLORS } from '../OwnerPaymentsScreen.styles';
import { BANK_HANDLES, applyBankHandle, applyPhoneAsUpi } from './OwnerPaymentSetupGate';

export interface OwnerPaymentSetupModalProps {
  showUpiModal: boolean;
  setShowUpiModal: (show: boolean) => void;
  loadingBank: boolean;
  upiId: string;
  handleUpiChange: (text: string) => void;
  upiError: string;
  phoneNumber: string;
  handlePhoneChange: (text: string) => void;
  phoneError: string;
  qrCode: string | null;
  newQrCode: any;
  pickQrCode: () => void;
  qrError: string;
  savingBank: boolean;
  handleSaveBank: () => void;
  t: (key: string) => string;
}

export const OwnerPaymentSetupModal: React.FC<OwnerPaymentSetupModalProps> = ({
  showUpiModal,
  setShowUpiModal,
  loadingBank,
  upiId,
  handleUpiChange,
  upiError,
  phoneNumber,
  handlePhoneChange,
  phoneError,
  qrCode,
  newQrCode,
  pickQrCode,
  qrError,
  savingBank,
  handleSaveBank,
  t,
}) => {
  return (
    <Modal visible={showUpiModal} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowUpiModal(false)} />
        <View style={styles.modalContentPremium}>
          <View style={styles.modalHeaderPremium}>
            <View>
              <Text style={styles.modalTitlePremium}>{t('Payment settings') || 'Payment Settings'}</Text>
              <Text style={styles.modalSubtitlePremium}>{t('Manage receiving details') || 'Manage how you receive rent'}</Text>
            </View>
            <TouchableOpacity onPress={() => setShowUpiModal(false)} activeOpacity={0.7}>
              <View style={styles.closeBtnCirclePremium}>
                <Ionicons name="close" size={24} color="#64748B" />
              </View>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.upiModalBodyPremium}>
            {loadingBank ? (
              <View style={{ paddingVertical: 100, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={COLORS.primaryBlue} />
                <Text style={{ marginTop: 12, color: COLORS.textSecondary }}>{t('Loading details') || 'Loading details...'}</Text>
              </View>
            ) : (
              <>
                <View style={styles.inputGroupPremium}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.inputLabelPremium}>{t('Upi id label') || 'Your Personal UPI ID'}</Text>
                    {Boolean(upiError) && <Text style={{ fontSize: 11, color: COLORS.dangerRed, fontWeight: '700' }}>{upiError}</Text>}
                  </View>
                  <View style={[styles.inputContainerPremium, Boolean(upiId) && styles.inputContainerActive, Boolean(upiError) && { borderColor: COLORS.dangerRed }]}>
                    <MaterialCommunityIcons name="shield-check-outline" size={22} color={upiError ? COLORS.dangerRed : upiId ? '#8B5CF6' : '#94A3B8'} style={styles.inputIconLeft} />
                    <TextInput
                      style={styles.textInputPremium}
                      placeholder="9876543210@upi or name@ybl"
                      placeholderTextColor="#94A3B8"
                      value={upiId}
                      onChangeText={handleUpiChange}
                      autoCapitalize="none"
                    />
                    {Boolean(upiId && !upiError) && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
                  </View>

                  {/* Bank Handles Suggestions */}
                  <View style={styles.bankSuggestionsContainer}>
                    <View style={styles.bankSuggestionsHeader}>
                      <Text style={styles.bankSuggestionsLabel}>{t('Bank Handles') || 'Bank Handles'}</Text>
                      {Boolean(phoneNumber && phoneNumber.length === 10) && (
                        <TouchableOpacity
                          onPress={() => applyPhoneAsUpi(phoneNumber, upiId, handleUpiChange)}
                          style={styles.bankUsePhoneBtn}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="phone-portrait-outline" size={11} color="#7C3AED" />
                          <Text style={styles.bankUsePhoneText}>{t('Use Phone') || 'Use Phone'}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bankChipsScroll}>
                      {BANK_HANDLES.map((bank) => {
                        const isSelected = upiId.toLowerCase().endsWith(bank.handle.toLowerCase());
                        return (
                          <TouchableOpacity
                            key={bank.id}
                            style={[styles.bankChip, isSelected && styles.bankChipSelected]}
                            onPress={() => applyBankHandle(bank.handle, upiId, phoneNumber, handleUpiChange)}
                            activeOpacity={0.7}
                          >
                            <Text style={[styles.bankChipHandle, isSelected && styles.bankChipHandleSelected]}>
                              {bank.handle}
                            </Text>
                            <Text style={[styles.bankChipName, isSelected && styles.bankChipNameSelected]}>
                              {bank.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>

                <View style={styles.inputGroupPremium}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.inputLabelPremium}>{t('Phone number') || 'Phone Number'}</Text>
                    {Boolean(phoneError) && <Text style={{ fontSize: 11, color: COLORS.dangerRed, fontWeight: '700' }}>Invalid Phone</Text>}
                  </View>
                  <View style={[styles.inputContainerPremium, Boolean(phoneNumber) && styles.inputContainerActive, Boolean(phoneError) && { borderColor: COLORS.dangerRed }]}>
                    <MaterialCommunityIcons name="phone-outline" size={22} color={phoneError ? COLORS.dangerRed : phoneNumber ? '#8B5CF6' : '#94A3B8'} style={styles.inputIconLeft} />
                    <TextInput
                      style={styles.textInputPremium}
                      placeholder="Enter 10 digit number"
                      placeholderTextColor="#94A3B8"
                      value={phoneNumber}
                      onChangeText={handlePhoneChange}
                      keyboardType="numeric"
                      maxLength={10}
                    />
                    {Boolean(phoneNumber.length === 10 && !phoneError) && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
                  </View>
                </View>

                <View style={styles.qrGroupPremium}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={styles.inputLabelPremium}>{t('Payment qr scanner') || 'Payment QR Scanner'}</Text>
                    {Boolean(qrError) && <Text style={{ fontSize: 11, color: COLORS.dangerRed, fontWeight: '700' }}>Upload Screenshot</Text>}
                  </View>
                  <TouchableOpacity
                    style={[styles.premiumQrBox, Boolean(newQrCode || qrCode) && styles.premiumQrBoxActive, Boolean(qrError) && { borderColor: COLORS.dangerRed }]}
                    onPress={pickQrCode}
                    activeOpacity={0.8}
                  >
                    {newQrCode || qrCode ? (
                      <View style={styles.premiumQrPreview}>
                        <Image source={{ uri: newQrCode ? newQrCode.uri : qrCode }} style={styles.qrImageLarge} />
                        <View style={styles.qrOverlayPremium}>
                          <LinearGradient colors={['rgba(139, 92, 246, 0.9)', 'rgba(109, 40, 217, 0.9)']} style={styles.qrChangeBadge}>
                            <Ionicons name="camera-reverse" size={20} color="#FFF" />
                            <Text style={styles.qrChangeText}>{t('Change') || 'Change'}</Text>
                          </LinearGradient>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.qrPlaceholderPremium}>
                        <View style={styles.qrIconWrapperPremium}>
                          <Ionicons name="scan-outline" size={40} color={qrError ? COLORS.dangerRed : '#8B5CF6'} />
                        </View>
                        <Text style={[styles.qrTitlePremium, Boolean(qrError) && { color: COLORS.dangerRed }]}>
                          {qrError ? t('upload_required') : t('Upload scanner qr')}
                        </Text>
                        <Text style={styles.qrSubtitlePremium}>{t('Qr sub') || 'Screenshot of your QR'}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.premiumSubmitBtn, (savingBank || !upiId || Boolean(upiError) || !phoneNumber || Boolean(phoneError)) && { opacity: 0.8 }]}
                  onPress={handleSaveBank}
                  disabled={Boolean(savingBank || !upiId || upiError || !phoneNumber || phoneError)}
                  activeOpacity={0.8}
                >
                  <LinearGradient colors={['#8B5CF6', '#6D28D9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.premiumSubmitGradient}>
                    {savingBank ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <>
                        <Ionicons name="cloud-upload-outline" size={20} color="#FFF" />
                        <Text style={styles.premiumSubmitText}>{t('Save changes') || 'Save Changes'}</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default OwnerPaymentSetupModal;

