import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/navigation.types';
import { AuthBackgroundWrapper } from '../../components/auth/AuthBackgroundWrapper';
import { OtpInputRow } from '../../components/auth/OtpInputRow';
import { ASSET_REGISTRY } from '../../../infrastructure/assets/assetRegistry';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { mockAuthService } from '../../../services/auth/mockAuthService';
import { useBuilding } from '../../../context/BuildingContext';
import { useOwnerAccount } from '../../../context/OwnerAccountContext';
import { normalizeOwnerPhone, purgeOwnerAccountLocalData } from '../../../context/ownerAccountSync';
import { useLanguage } from '../../../utils/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerAuth'>;

type AuthStep = 'PHONE' | 'OTP';

export const OwnerAuthScreen: React.FC<Props> = ({ navigation }) => {
  const { resetBuildingData, refreshBuildingData } = useBuilding();
  const { loadAccounts } = useOwnerAccount();
  const { t } = useLanguage();
  const [step, setStep] = useState<AuthStep>('PHONE');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [countdown]);


  const handleSendOtp = async () => {
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      Alert.alert(
        t('invalid_phone') || 'Invalid Phone',
        t('enter_valid_10_digit_mobile') || 'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    setIsLoading(true);
    try {
      await mockAuthService.requestOtp(cleanPhone);
      await AsyncStorage.setItem('ownerPhone', cleanPhone);
      setStep('OTP');
      setCountdown(30);
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', err.message || t('failed_to_send_otp') || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (otp.trim().length !== 4) {
      Alert.alert(
        t('incomplete_otp') || 'Incomplete OTP',
        t('enter_4_digit_verification') || 'Please enter the 4-digit verification code.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await mockAuthService.verifyOtp(phone, otp, 'owner');
      if (!result.success) {
        Alert.alert(
          t('verification_failed') || 'Verification Failed',
          result.error || t('invalid_otp') || 'Invalid OTP'
        );
        setIsLoading(false);
        return;
      }

      // Check if this owner is already registered as an Owner
      let isRegistered = Boolean(result.isOwnerRegistered);
      if (!isRegistered && result.isOwnerRegistered === undefined) {
        isRegistered = await mockAuthService.isUserRegistered('owner', phone);
      }

      if (isRegistered) {
        if (!result.user) {
          const user = await mockAuthService.getUser('owner', phone);
          if (user) {
            await mockAuthService.saveSession(user, 'owner');
          }
        }
        await AsyncStorage.setItem('ownerPhone', cleanPhone);
        await AsyncStorage.setItem('userPhone', cleanPhone);
        await AsyncStorage.setItem(
          '@owner_user',
          JSON.stringify({ mobile: cleanPhone, phone: cleanPhone, role: 'owner' })
        );

        // Clear any mismatched cached property data from previous different owner accounts
        try {
          const oldPropRaw = await AsyncStorage.getItem('@registered_property_data');
          if (oldPropRaw) {
            const oldProp = JSON.parse(oldPropRaw);
            const oldPhone = (oldProp.ownerPhone || '').replace(/\D/g, '').slice(-10);
            if (oldPhone && oldPhone !== cleanPhone) {
              resetBuildingData();
              await AsyncStorage.removeItem('@registered_property_data');
              await AsyncStorage.removeItem('@local_floors_data');
              await AsyncStorage.removeItem('selectedAccountId');
              await AsyncStorage.removeItem('loggedInOwnerAccounts');
            }
          }
        } catch {}
        await loadAccounts();
        refreshBuildingData().catch(() => {});

        navigation.reset({
          index: 0,
          routes: [{ name: 'OwnerDashboard' }],
        });
        return;
      } else {
        // Clear any stale cached owner/property data for this phone from deleted databases
        await purgeOwnerAccountLocalData({ phones: [cleanPhone] });
        try {
          const rawAccs = await AsyncStorage.getItem('loggedInOwnerAccounts');
          if (rawAccs) {
            const parsed = JSON.parse(rawAccs);
            if (Array.isArray(parsed)) {
              const remaining = parsed.filter(
                (a: any) => normalizeOwnerPhone(a?.phone || a?.id) !== cleanPhone
              );
              await AsyncStorage.setItem('loggedInOwnerAccounts', JSON.stringify(remaining));
            }
          }
        } catch {}
        await loadAccounts();
        // Not registered -> Navigate to Owner Registration screen
        navigation.navigate('OwnerRegistration', { phone });
      }
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', err.message || t('otp_verification_failed') || 'OTP verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setIsLoading(true);
    const cleanPhone = phone.trim().replace(/\D/g, '');
    try {
      await mockAuthService.requestOtp(cleanPhone);
      setCountdown(30);
      Alert.alert(
        t('otp_sent') || 'OTP Sent',
        t('otp_sent_sms') || 'A verification code has been sent to your mobile number via SMS.'
      );
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', err.message || t('failed_to_resend_otp') || 'Failed to resend OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePhone = () => {
    setStep('PHONE');
    setOtp('');
  };

  return (
    <AuthBackgroundWrapper
      title={t('welcome_owner') || 'Welcome Owner'}
      subtitle={t('owner_auth_subtitle') || "Let's get you started with your property management"}
      shiftAmount={step === 'OTP' ? -75 : -55}
      backgroundSource={ASSET_REGISTRY.owner_auth_background}
      onBack={() => navigation.goBack()}
    >
      {/* Top Shield Icon Badge (Screenshot 2) */}
      <View style={styles.shieldWrapper}>
        <View style={styles.shieldBadge}>
          <MaterialCommunityIcons
            name="shield-check"
            size={28}
            color="#5B21B6"
          />
        </View>
      </View>

      <Text style={styles.cardTitle}>
        {step === 'OTP' ? t('verify_otp') || 'Verify OTP' : t('get_started') || 'Get Started'}
      </Text>
      <Text style={styles.cardSubtitle}>
        {step === 'OTP'
          ? `${t('enter_4_digit_code_sent_to') || 'Enter the 4-digit code sent to'} +91 ${phone}`
          : t('enter_mobile_to_continue') || 'Enter your mobile number to continue'}
      </Text>

      {/* Phone Input Box (Screenshot 2) */}
      <View style={styles.inputBox}>
        <MaterialCommunityIcons
          name="phone-outline"
          size={22}
          color="#94A3B8"
          style={styles.fieldIcon}
        />
        <TextInput
          style={styles.textInput}
          placeholder={t('enter_mobile_number') || 'Enter mobile number'}
          placeholderTextColor="#94A3B8"
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={(value) => setPhone(value.replace(/\D/g, ''))}
          editable={step === 'PHONE'}
          testID="owner-phone-input"
        />
        {step === 'OTP' && (
          <Pressable onPress={handleChangePhone} hitSlop={8}>
            <Text style={styles.editPhoneText}>{t('edit') || 'Edit'}</Text>
          </Pressable>
        )}
      </View>

      {/* OTP Boxes (Screenshot 2) */}
      {step === 'OTP' && (
        <OtpInputRow
          value={otp}
          onChangeOtp={setOtp}
          onResendOtp={handleResendOtp}
          disabled={isLoading}
          countdown={countdown}
        />
      )}

      {/* CTA Button (Screenshot 2) */}
      <Pressable
        onPress={() => {
          if (step === 'PHONE') handleSendOtp();
          else handleVerifyOtp();
        }}
        disabled={isLoading}
        style={({ pressed }) => [
          styles.ctaButtonWrapper,
          pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
        ]}
        testID="owner-cta-button"
      >
        <LinearGradient
          colors={['#5B21B6', '#7C3AED', '#9333EA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.8 }}
          style={styles.gradientCta}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.ctaButtonText}>
              {step === 'PHONE' ? t('get_started') || 'Get Started' : t('verify_otp') || 'Verify OTP'}
            </Text>
          )}
        </LinearGradient>
      </Pressable>

    </AuthBackgroundWrapper>
  );
};

const styles = StyleSheet.create({
  shieldWrapper: {
    alignItems: 'center',
    marginBottom: 10,
  },
  shieldBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  fieldIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '500',
  },
  editPhoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6D28D9',
  },
  ctaButtonWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 6,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 6,
  },
  gradientCta: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
