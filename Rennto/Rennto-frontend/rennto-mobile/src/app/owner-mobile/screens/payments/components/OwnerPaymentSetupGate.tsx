import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
  Animated,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import styles, { COLORS } from '../OwnerPaymentsScreen.styles';

export const BANK_HANDLES = [
  { id: 'upi', handle: '@upi', label: 'BHIM' },
  { id: 'ybl', handle: '@ybl', label: 'PhonePe' },
  { id: 'oksbi', handle: '@oksbi', label: 'SBI' },
  { id: 'okhdfcbank', handle: '@okhdfcbank', label: 'HDFC' },
  { id: 'paytm', handle: '@paytm', label: 'Paytm' },
  { id: 'okaxis', handle: '@okaxis', label: 'Axis' },
  { id: 'okicici', handle: '@okicici', label: 'ICICI' },
  { id: 'ibl', handle: '@ibl', label: 'IBL' },
];

export const applyBankHandle = (
  handle: string,
  currentUpi: string,
  phone: string,
  onUpiChange: (text: string) => void
) => {
  let basePrefix = '';
  if (currentUpi && currentUpi.includes('@')) {
    basePrefix = currentUpi.split('@')[0];
  } else if (currentUpi) {
    basePrefix = currentUpi.replace(/@/g, '');
  } else if (phone) {
    basePrefix = phone.trim();
  } else {
    basePrefix = '9876543210';
  }
  if (/^\d+$/.test(basePrefix)) {
    basePrefix = basePrefix.slice(0, 10);
  }
  onUpiChange(`${basePrefix}${handle}`);
};

export const applyPhoneAsUpi = (
  phone: string,
  currentUpi: string,
  onUpiChange: (text: string) => void
) => {
  const cleanPhone = (phone || '9876543210').replace(/[^0-9]/g, '').slice(0, 10);
  let currentHandle = '@upi';
  if (currentUpi && currentUpi.includes('@')) {
    currentHandle = '@' + currentUpi.split('@')[1];
  }
  onUpiChange(`${cleanPhone}${currentHandle}`);
};

export interface OwnerPaymentSetupGateProps {
  isSetupMode: boolean;
  pulseAnim: Animated.Value;
  showUpiModal?: boolean;
  setShowUpiModal?: (show: boolean) => void;
  loadingBank?: boolean;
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

export const OwnerPaymentSetupGate: React.FC<OwnerPaymentSetupGateProps> = ({
  pulseAnim,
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
    <SafeAreaView style={styles.setupGateContainer} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={styles.setupGateContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.setupGateCard}>
          <View style={styles.setupGateHeader}>
            <View style={styles.setupGateIconCircle}>
              <Animated.View style={[styles.setupGatePulse, { transform: [{ scale: pulseAnim }] }]} />
              <MaterialCommunityIcons name="wallet-plus" size={32} color="#8B5CF6" />
            </View>
            <Text style={styles.setupGateTitle}>{t('Activate payments') || 'Activate payments'}</Text>
            <Text style={styles.setupGateSubtitle}>{t('Setup payment desc') || 'Setup payment desc'}</Text>
          </View>

          <View style={styles.setupGateBody}>
            {/* UPI ID Field */}
            <View style={styles.setupGateInputGroup}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.setupGateLabel}>{t('UPI ID') || 'UPI ID'}</Text>
                {Boolean(upiError) && <Text style={{ fontSize: 11, color: COLORS.dangerRed, fontWeight: '700' }}>{upiError}</Text>}
              </View>
              <View style={[styles.setupGateInput, Boolean(upiId) && styles.setupGateInputActive, Boolean(upiError) && { borderColor: COLORS.dangerRed }]}>
                <MaterialCommunityIcons name="at" size={20} color={upiError ? COLORS.dangerRed : upiId ? '#8B5CF6' : '#94A3B8'} />
                <TextInput
                  style={styles.setupGateTextInput}
                  placeholder="9876543210@upi or name@ybl"
                  placeholderTextColor="#94A3B8"
                  value={upiId}
                  onChangeText={handleUpiChange}
                  autoCapitalize="none"
                />
                {Boolean(upiId && !upiError) && <Ionicons name="checkmark-circle" size={18} color="#10B981" />}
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

            {/* Phone Number Field */}
            <View style={styles.setupGateInputGroup}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.setupGateLabel}>{t('PHONE NUMBER') || 'PHONE NUMBER'}</Text>
                {Boolean(phoneError) && <Text style={{ fontSize: 11, color: COLORS.dangerRed, fontWeight: '700' }}>{phoneError}</Text>}
              </View>
              <View style={[styles.setupGateInput, Boolean(phoneNumber) && styles.setupGateInputActive, Boolean(phoneError) && { borderColor: COLORS.dangerRed }]}>
                <Ionicons name="call" size={18} color={phoneError ? COLORS.dangerRed : phoneNumber ? '#8B5CF6' : '#94A3B8'} />
                <TextInput
                  style={styles.setupGateTextInput}
                  placeholder={t('enter_10_digit_number')}
                  placeholderTextColor="#94A3B8"
                  value={phoneNumber}
                  onChangeText={handlePhoneChange}
                  keyboardType="numeric"
                  maxLength={10}
                />
                {Boolean(phoneNumber && phoneNumber.length === 10 && !phoneError) && (
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                )}
              </View>
            </View>

            {/* Payment QR Box */}
            <View style={styles.setupGateQrGroup}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.setupGateLabel}>{t('PAYMENT QR') || 'PAYMENT QR'}</Text>
                {Boolean(qrError) && <Text style={{ fontSize: 11, color: COLORS.dangerRed, fontWeight: '700' }}>{qrError}</Text>}
              </View>
              <TouchableOpacity
                style={[
                  styles.setupGateQrBox,
                  Boolean(newQrCode || qrCode) && styles.setupGateQrBoxActive,
                  Boolean(qrError) && { borderColor: COLORS.dangerRed },
                ]}
                onPress={pickQrCode}
                activeOpacity={0.8}
              >
                {newQrCode || qrCode ? (
                  <View style={styles.setupGateQrPreview}>
                    <Image source={{ uri: newQrCode ? newQrCode.uri : qrCode }} style={styles.setupGateQrImage} resizeMode="contain" />
                    <View style={styles.setupGateQrBadge}>
                      <Ionicons name="camera-reverse" size={12} color="#FFF" />
                      <Text style={styles.setupGateQrBadgeText}>{t('Change') || 'Change'}</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.setupGateQrPlaceholder}>
                    <MaterialCommunityIcons name="qrcode-scan" size={32} color={qrError ? COLORS.dangerRed : '#8B5CF6'} />
                    <Text style={[styles.setupGateQrText, Boolean(qrError) && { color: COLORS.dangerRed }]}>
                      {qrError ? qrError : t('Upload qr') || 'Upload qr'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Complete Setup Button */}
            <TouchableOpacity
              style={[
                styles.setupGateBtn,
                savingBank && styles.setupGateBtnDisabled,
              ]}
              onPress={handleSaveBank}
              disabled={savingBank}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#A78BFA', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.setupGateBtnGradient}
              >
                {savingBank ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Text style={styles.setupGateBtnText}>{t('Complete setup') || 'Complete setup'}</Text>
                    <Ionicons name="arrow-forward" size={16} color="#FFF" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Footer */}
            <View style={styles.setupGateFooter}>
              <MaterialCommunityIcons name="shield-check" size={16} color="#64748B" />
              <Text style={styles.setupGateFooterText}>{t('Secure & Encrypted') || 'Secure & Encrypted'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default OwnerPaymentSetupGate;
