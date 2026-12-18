import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  ImageBackground,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../../services/api/authApi';
import { tokenStorage } from '../../../services/storage/tokenStorage';
import { markAuthenticatedOnboardingState } from '../../../services/auth/sessionManager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../../../utils/LanguageContext';

export default function TenantVerificationScreen() {
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const mobile = route.params?.mobile || '';

  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Smooth upward shift when keyboard opens so icon, titles, and card move together
  const shiftY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      const duration = Platform.OS === 'ios' ? e?.duration || 250 : 200;
      Animated.timing(shiftY, {
        toValue: -55, // Shifts the icon, titles, and card together right above the keyboard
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

  const handleVerify = async () => {
    Keyboard.dismiss();
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 4) {
      Alert.alert(t('invalid_otp'), t('invalid_otp_4_or_6'));
      return;
    }

    setIsLoading(true);

    try {
      const cleanedMobile = mobile.trim().replace(/\D/g, '');
      if (cleanedMobile) {
        const verifyRes = await authApi.verifyOtp({ phone: cleanedMobile, otp: cleanOtp, role: 'TENANT' });
        const verifyData = verifyRes?.data?.data;
        if (verifyData?.accessToken) {
          await tokenStorage.setTokens(verifyData.accessToken, verifyData.refreshToken, 'TENANT');
          await markAuthenticatedOnboardingState('tenant');
        }
        await AsyncStorage.setItem('tenantPhone', cleanedMobile);
        Alert.alert(t('success'), t('verification_complete_welcome'), [
          {
            text: t('continue'),
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'TenantDashboard', params: { mobile: cleanedMobile } }],
              });
            },
          },
        ]);
        return;
      }

      // If no mobile was passed in params, show simulated success
      setTimeout(() => {
        setIsLoading(false);
        Alert.alert(t('success'), t('verification_complete_welcome'), [
          {
            text: t('continue'),
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'TenantDashboard' }],
              });
            },
          },
        ]);
      }, 800);
    } catch (err: any) {
      const msg = err?.response?.data?.error?.message || err?.message || t('otp_verification_failed');
      Alert.alert(t('error'), msg);
      setIsLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require('../../../../assets/tenant_bg.jpg')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="arrow-left" size={24} color="#260B55" />
        </TouchableOpacity>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Unified Animated Block: Top Icon, Verification Text, and Card shift together smoothly */}
              <Animated.View
                style={{
                  width: '100%',
                  alignItems: 'center',
                  transform: [{ translateY: shiftY }],
                }}
              >
                <View style={styles.topIconWrapper}>
                  <View style={styles.topIconCircle}>
                    <Image
                      source={require('../../../../assets/rent2.png')}
                      style={styles.logoImage}
                      resizeMode="contain"
                    />
                  </View>
                </View>

                <Text style={styles.title}>{t('verify_otp')}</Text>
                <Text style={styles.subtitle}>
                  {`${t('enter_4_digit_code_sent_to')} ${mobile ? `+91 ${mobile}` : ''}`}
                </Text>

                <View style={styles.card}>
                  <TextInput
                    style={styles.otpInput}
                    placeholder="• • • •"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={otp}
                    onChangeText={setOtp}
                    textAlign="center"
                  />

                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.buttonWrapper}
                    onPress={handleVerify}
                    disabled={isLoading}
                  >
                    <LinearGradient
                      colors={['#6318AF', '#7C3AED']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.gradientButton}
                    >
                      {isLoading ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <Text style={styles.buttonText}>{t('verify_otp')}</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  topIconWrapper: {
    marginBottom: 16,
  },
  topIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  logoImage: {
    width: 44,
    height: 44,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#260B55',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 28,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#260B55',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },
  otpInput: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E9D5FF',
    backgroundColor: '#FAF8FF',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 8,
    color: '#1E1B4B',
    marginBottom: 20,
  },
  buttonWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradientButton: {
    width: '100%',
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '700',
  },
});
