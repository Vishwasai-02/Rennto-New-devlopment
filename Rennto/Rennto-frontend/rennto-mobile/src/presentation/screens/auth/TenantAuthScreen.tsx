import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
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
import { useLanguage } from '../../../utils/LanguageContext';
import { styles } from './TenantAuthScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'TenantAuth'>;

type AuthStep = 'PHONE' | 'OTP' | 'REGISTER';

export const TenantAuthScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useLanguage();
  const [step, setStep] = useState<AuthStep>('PHONE');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [fullName, setFullName] = useState('');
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
      await AsyncStorage.setItem('tenantPhone', cleanPhone);
      setStep('OTP');
      setCountdown(30);
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', err.message || t('failed_to_send_otp') || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length !== 4) {
      Alert.alert(
        t('incomplete_otp') || 'Incomplete OTP',
        t('enter_4_digit_verification') || 'Please enter the 4-digit verification code.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await mockAuthService.verifyOtp(phone, otp, 'tenant');
      if (!result.success) {
        Alert.alert(
          t('verification_failed') || 'Verification Failed',
          result.error || t('invalid_otp') || 'Invalid OTP'
        );
        setIsLoading(false);
        return;
      }

      // Check if this tenant is already registered as a Tenant
      let isRegistered = Boolean(result.isTenantRegistered);
      if (!isRegistered && result.isTenantRegistered === undefined) {
        isRegistered = await mockAuthService.isUserRegistered('tenant', phone);
      }

      if (isRegistered) {
        await AsyncStorage.multiRemove([
          '@tenant_active_stay',
          '@registered_property_data',
          '@local_floors_data',
        ]);
        if (!result.user) {
          const user = await mockAuthService.getUser('tenant', phone);
          if (user) {
            await mockAuthService.saveSession(user, 'tenant');
          }
        }
        navigation.reset({
          index: 0,
          routes: [{ name: 'TenantDashboard' }],
        });
        return;
      } else {
        // Not registered -> move to registration step (Screenshot 1 & 3)
        setStep('REGISTER');
      }
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', err.message || t('otp_verification_failed') || 'OTP verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      Alert.alert(
        t('name_required') || 'Name Required',
        t('enter_full_name_required') || 'Please enter your full name to complete registration.'
      );
      return;
    }

    setIsLoading(true);
    try {
      await AsyncStorage.multiRemove([
        '@tenant_active_stay',
        '@registered_property_data',
        '@local_floors_data',
      ]);
      const res = await mockAuthService.registerTenant(phone, fullName);
      navigation.reset({
        index: 0,
        routes: [{ name: 'TenantDashboard' }],
      });
      return;
    } catch (err: any) {
      Alert.alert(
        t('registration_error') || 'Registration Error',
        err.message || t('could_not_register') || 'Could not register'
      );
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
      title={t('welcome_tenant') || 'Welcome Tenant'}
      subtitle={t('tenant_auth_subtitle') || "Let's get you started with your rental search"}
      shiftAmount={step === 'OTP' ? -75 : -55}
      backgroundSource={ASSET_REGISTRY.tenant_auth_background}
      onBack={() => navigation.goBack()}
    >
      {/* Top Shield Icon Badge (matching Screenshot 1, 2, 3) */}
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
        {step === 'OTP'
          ? t('verify_otp') || 'Verify OTP'
          : step === 'REGISTER'
          ? t('complete_registration') || 'Complete Registration'
          : t('get_started') || 'Get Started'}
      </Text>
      <Text style={styles.cardSubtitle}>
        {step === 'OTP'
          ? `${t('enter_4_digit_code_sent_to') || 'Enter the 4-digit code sent to'} +91 ${phone}`
          : step === 'REGISTER'
          ? t('enter_full_name_to_register') || 'Enter your full name to complete registration'
          : t('enter_mobile_to_continue') || 'Enter your mobile number to continue'}
      </Text>

      {/* Phone Field */}
      {step === 'REGISTER' ? (
        // Verified Phone Row with Yellow Highlight (Screenshot 1 & 3)
        <View style={[styles.inputBox, styles.inputBoxVerified]}>
          <View style={styles.inputLeft}>
            <MaterialCommunityIcons
              name="phone-outline"
              size={22}
              color="#64748B"
              style={styles.fieldIcon}
            />
            <Text style={styles.verifiedPhoneText}>{phone}</Text>
          </View>
          <View style={styles.verifiedBadge}>
            <MaterialCommunityIcons
              name="check-circle"
              size={18}
              color="#16A34A"
            />
            <Text style={styles.verifiedLabel}>{t('verified') || 'Verified'}</Text>
          </View>
        </View>
      ) : (
        // Editable Phone Input or Phone in OTP State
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
            testID="tenant-phone-input"
          />
          {step === 'OTP' && (
            <Pressable onPress={handleChangePhone} hitSlop={8}>
              <Text style={styles.editPhoneText}>{t('edit') || 'Edit'}</Text>
            </Pressable>
          )}
        </View>
      )}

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

      {/* Full Name Input (Screenshot 1 & 3) */}
      {step === 'REGISTER' && (
        <View style={[styles.inputBox, styles.nameInputBox]}>
          <MaterialCommunityIcons
            name="account-outline"
            size={22}
            color="#8B5CF6"
            style={styles.fieldIcon}
          />
          <TextInput
            style={styles.textInput}
            placeholder={t('enter_full_name') || 'Enter Full Name'}
            placeholderTextColor="#94A3B8"
            value={fullName}
            onChangeText={setFullName}
            autoFocus
            testID="tenant-name-input"
          />
        </View>
      )}

      {/* Purple Gradient CTA Button */}
      <Pressable
        onPress={() => {
          if (step === 'PHONE') handleSendOtp();
          else if (step === 'OTP') handleVerifyOtp();
          else handleRegister();
        }}
        disabled={isLoading}
        style={({ pressed }) => [
          styles.ctaButtonWrapper,
          pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
        ]}
        testID="tenant-cta-button"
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
              {step === 'PHONE'
                ? t('get_started') || 'Get Started'
                : step === 'OTP'
                ? t('verify_otp') || 'Verify OTP'
                : t('register') || 'Register'}
            </Text>
          )}
        </LinearGradient>
      </Pressable>

    </AuthBackgroundWrapper>
  );
};
