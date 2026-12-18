import { useState, useRef, useEffect } from 'react';
import { Keyboard, Alert, Animated, Platform } from 'react-native';
import { translateText } from '../../../utils/LanguageContext';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../../../services/api/authApi';
import { demoOtpNotifier } from '../../../services/auth/demoOtpNotifier';
import { tenantApi } from '../../../services/api/tenantApi';
import { tokenStorage } from '../../../services/storage/tokenStorage';
import { markAuthenticatedOnboardingState } from '../../../services/auth/sessionManager';

export function useTenantRegisterForm() {
  const navigation = useNavigation<any>();
  const [mobile, setMobile] = useState('');
  const [fullName, setFullName] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '']);
  const [focusedOtpIndex, setFocusedOtpIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const shiftY = useRef(new Animated.Value(0)).current;
  const otpSentRef = useRef(otpSent);

  useEffect(() => {
    otpSentRef.current = otpSent;
  }, [otpSent]);

  const otpRefs = useRef<(any | null)[]>([]);
  const nameInputRef = useRef<any>(null);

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

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      const duration = Platform.OS === 'ios' ? e?.duration || 250 : 200;
      const targetShift = otpSentRef.current ? -75 : -55;
      Animated.timing(shiftY, {
        toValue: targetShift, // Shifts the icon, titles, and card together right above the keyboard (taller in OTP mode)
        duration,
        useNativeDriver: true,
      }).start();
    };

    const onHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? e?.duration || 250 : 200;
      Animated.timing(shiftY, {
        toValue: 0,
        duration,
        useNativeDriver: true,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [shiftY]);

  const handleGetOtp = async () => {
    if (otpSent && countdown > 0) return;
    Keyboard.dismiss();
    const cleanedMobile = mobile.trim().replace(/\D/g, '');

    if (!cleanedMobile) {
      Alert.alert(translateText('required_title'), translateText('please_enter_mobile'));
      return;
    }

    if (cleanedMobile.length !== 10) {
      Alert.alert(translateText('invalid_number'), translateText('enter_valid_phone'));
      return;
    }

    setIsLoading(true);

    try {
      const response = await authApi.sendOtp({ phone: cleanedMobile, mobile: cleanedMobile });
      const rawDemoOtp = response?.data?.data?.demoOtp ?? response?.data?.demoOtp;
      if (typeof rawDemoOtp === 'string' && rawDemoOtp.trim()) {
        demoOtpNotifier.show(rawDemoOtp.trim());
      } else {
        demoOtpNotifier.clear();
      }
      Alert.alert(translateText('otp_sent_title'), translateText('otp_sent_sms_msg'));
      setOtpSent(true);
      setCountdown(30);
      setOtp(['', '', '', '']);
      setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 150);
    } catch (e: any) {
      console.warn('Backend sendOtp:', e);
      const msg = e?.response?.data?.error?.message || translateText('failed_send_otp');
      Alert.alert(translateText('error'), msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (otpCode?: string) => {
    Keyboard.dismiss();
    const code = otpCode || otp.join('');

    if (code.length < 4) {
      Alert.alert(translateText('incomplete_otp'), translateText('enter_all_4_otp'));
      return;
    }

    setIsLoading(true);
    const cleanedMobile = mobile.trim().replace(/\D/g, '');
    const cleanedName = fullName.trim();

    try {
      // 1. Verify live OTP against backend for TENANT role
      const verifyRes = await authApi.verifyOtp({ phone: cleanedMobile, otp: code, role: 'TENANT' });
      const verifyData = verifyRes?.data?.data;

      // Clear any stale stay or property data from previous sessions
      await AsyncStorage.multiRemove([
        '@tenant_active_stay',
        '@registered_property_data',
        '@local_floors_data',
      ]);

      // If user already registered as tenant in backend, directly navigate to TenantDashboard
      if (verifyData?.isTenantRegistered || (verifyData?.role === 'TENANT' && verifyData?.accessToken)) {
        if (verifyData.accessToken) {
          await tokenStorage.setTokens(verifyData.accessToken, verifyData.refreshToken, 'TENANT');
          await markAuthenticatedOnboardingState('tenant');
        }
        await AsyncStorage.setItem('tenantPhone', cleanedMobile);
        const serverName = (verifyData.user?.fullName || verifyData.user?.name || '').trim();
        const effectiveName = serverName || cleanedName;
        if (effectiveName) {
          await AsyncStorage.setItem('tenantName', effectiveName);
        }
        if (!serverName && cleanedName && verifyData.accessToken) {
          tenantApi.updateProfile({ fullName: cleanedName }).catch(() => {});
        }
        navigation.reset({
          index: 0,
          routes: [{ name: 'TenantDashboard', params: { fullName: effectiveName, mobile: cleanedMobile } }],
        });
        return;
      }

      // 2. Call Backend API to store Tenant directly into database!
      const regRes: any = await authApi.register({
        fullName: cleanedName,
        name: cleanedName,
        mobile: cleanedMobile,
        phone: cleanedMobile,
        role: 'TENANT',
        is_mobile_verified: true,
      });
      const regData = regRes?.data?.data;
      if (regData?.accessToken) {
        await tokenStorage.setTokens(regData.accessToken, regData.refreshToken, 'TENANT');
        await markAuthenticatedOnboardingState('tenant');
      }
      await AsyncStorage.setItem('tenantPhone', cleanedMobile);
      await AsyncStorage.setItem('tenantName', cleanedName);

      navigation.reset({
        index: 0,
        routes: [{ name: 'TenantDashboard', params: { fullName: cleanedName, mobile: cleanedMobile } }],
      });
    } catch (err: any) {
      const msg = err?.response?.data?.error?.message || err?.message || translateText('otp_verification_failed_msg');
      Alert.alert(translateText('error'), msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const numericText = text.replace(/[^0-9]/g, '');
    const updatedOtp = [...otp];

    if (numericText.length > 1) {
      // Handle paste
      const pastedDigits = numericText.slice(0, 4).split('');
      pastedDigits.forEach((digit, i) => {
        updatedOtp[i] = digit;
      });
      setOtp(updatedOtp);
      if (pastedDigits.length === 4) {
        handleVerify(updatedOtp.join(''));
      }
      return;
    }

    updatedOtp[index] = numericText;
    setOtp(updatedOtp);

    if (numericText && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }

    // Auto verify if all 4 digits entered
    const completeCode = updatedOtp.join('');
    if (completeCode.length === 4) {
      handleVerify(completeCode);
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleChangeNumber = () => {
    setOtpSent(false);
    setOtp(['', '', '', '']);
    setCountdown(0);
  };

  return {
    mobile,
    setMobile,
    fullName,
    setFullName,
    isFocused,
    setIsFocused,
    nameFocused,
    setNameFocused,
    otpSent,
    otp,
    focusedOtpIndex,
    setFocusedOtpIndex,
    isLoading,
    countdown,
    shiftY,
    otpRefs,
    nameInputRef,
    handleGetOtp,
    handleOtpChange,
    handleOtpKeyPress,
    handleVerify,
    handleChangeNumber,
  };
}
