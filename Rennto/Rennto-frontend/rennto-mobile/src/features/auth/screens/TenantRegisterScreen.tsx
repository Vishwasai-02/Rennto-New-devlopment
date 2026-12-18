import React from 'react';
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
  ScrollView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import styles from './TenantRegisterScreen.styles';
import { useTenantRegisterForm } from './useTenantRegisterForm';
import { useLanguage } from '../../../utils/LanguageContext';

export default function TenantRegisterScreen() {
  const { t } = useLanguage();
  const {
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
  } = useTenantRegisterForm();

  return (
    <ImageBackground
      source={require('../../../../assets/starting.png')}
      style={styles.backgroundImage}
      imageStyle={styles.backgroundImageStyle}
      resizeMode="cover"
    >
      <LinearGradient
        colors={[
          'rgba(255, 255, 255, 0.65)',
          'rgba(240, 230, 255, 0.68)',
          'rgba(226, 212, 255, 0.72)',
        ]}
        style={StyleSheet.absoluteFill}
      />
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardContainer}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Unified Animated Block: Top Icon, Welcome Text, and Card shift together smoothly */}
              <Animated.View
                style={{
                  width: '100%',
                  alignItems: 'center',
                  transform: [{ translateY: shiftY }],
                }}
              >
                {/* Top House Icon Badge */}
                <View style={styles.topIconWrapper}>
                  <View style={styles.topIconCircle}>
                    <Image
                      source={require('../../../../assets/rent2.png')}
                      style={styles.logoImage}
                      resizeMode="contain"
                    />
                  </View>
                </View>

                {/* Title & Subtitle */}
                <Text style={styles.title}>{t('welcome_tenant')}</Text>
                <Text style={styles.subtitle}>
                  {t('tenant_auth_subtitle')}
                </Text>

                {/* Central White Card */}
                <View style={styles.card}>
                  {/* Shield Icon Badge */}
                  <View style={styles.shieldBadge}>
                    <MaterialCommunityIcons name="shield-check" size={28} color="#6D28D9" />
                  </View>

                  {/* Card Title & Subtitle */}
                  <Text style={styles.cardTitle}>
                    {otpSent ? t('verify_otp') : t('get_started')}
                  </Text>
                  <Text style={styles.cardSubtitle}>
                    {otpSent
                      ? `${t('enter_4_digit_code_sent_to')} +91 ${mobile}`
                      : t('enter_mobile_name_continue')}
                  </Text>

                  {/* 1. Mobile Input Field */}
                  <View
                    style={[
                      styles.inputContainer,
                      isFocused && !otpSent && styles.inputContainerFocused,
                      otpSent && styles.inputContainerDisabled,
                    ]}
                  >
                    <Feather
                      name="phone"
                      size={20}
                      color="#7C3AED"
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[styles.input, otpSent && styles.inputTextDisabled]}
                      placeholder={t('enter_mobile_number')}
                      placeholderTextColor="#9CA3AF"
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={mobile}
                      onChangeText={setMobile}
                      editable={!otpSent}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      returnKeyType={otpSent ? 'default' : 'next'}
                      onSubmitEditing={() => nameInputRef.current?.focus()}
                    />
                    {otpSent && (
                      <TouchableOpacity
                        onPress={handleChangeNumber}
                        style={styles.changeBtn}
                      >
                        <Text style={styles.changeBtnText}>{t('edit')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* 2. Full Name Input Field */}
                  <View
                    style={[
                      styles.inputContainer,
                      nameFocused && !otpSent && styles.inputContainerFocused,
                      otpSent && styles.inputContainerDisabled,
                    ]}
                  >
                    <Feather
                      name="user"
                      size={20}
                      color="#7C3AED"
                      style={styles.inputIcon}
                    />
                    <TextInput
                      ref={nameInputRef}
                      style={[styles.input, otpSent && styles.inputTextDisabled]}
                      placeholder={t('enter_full_name')}
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="words"
                      value={fullName}
                      onChangeText={setFullName}
                      editable={!otpSent}
                      onFocus={() => setNameFocused(true)}
                      onBlur={() => setNameFocused(false)}
                      returnKeyType={otpSent ? 'default' : 'done'}
                      onSubmitEditing={otpSent ? undefined : handleGetOtp}
                    />
                  </View>

                  {/* 4 OTP Digit Boxes (shown after clicking Get OTP) */}
                  {otpSent && (
                    <View style={styles.otpSection}>
                      <Text style={styles.otpLabel}>{t('enter_4_digit_verification')}</Text>
                      <View style={styles.otpBoxesRow}>
                        {[0, 1, 2, 3].map((index) => (
                          <TextInput
                            key={index}
                            ref={(ref) => {
                              otpRefs.current[index] = ref;
                            }}
                            style={[
                              styles.otpBox,
                              focusedOtpIndex === index && styles.otpBoxFocused,
                              otp[index] ? styles.otpBoxFilled : null,
                            ]}
                            keyboardType="number-pad"
                            maxLength={1}
                            value={otp[index]}
                            onChangeText={(text) => handleOtpChange(text, index)}
                            onKeyPress={(e) => handleOtpKeyPress(e, index)}
                            onFocus={() => setFocusedOtpIndex(index)}
                            onBlur={() => setFocusedOtpIndex(null)}
                            textAlign="center"
                            selectTextOnFocus
                          />
                        ))}
                      </View>

                      <View style={styles.resendRow}>
                        <Text style={styles.resendQuestion}>
                          {`${t('wrong_number_or_no_otp')} `}
                        </Text>
                        <TouchableOpacity
                          onPress={handleGetOtp}
                          disabled={isLoading || countdown > 0}
                        >
                          <Text
                            style={[
                              styles.resendLink,
                              countdown > 0 && { color: '#9CA3AF' },
                            ]}
                          >
                            {countdown > 0 ? `${t('resend_in')} ${countdown}s` : t('resend')}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Primary Button */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.buttonWrapper}
                    onPress={otpSent ? () => handleVerify() : handleGetOtp}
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
                        <Text style={styles.buttonText}>
                          {otpSent ? t('verify_otp') : t('get_started')}
                        </Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* Footer Trust Badge */}
              <View style={styles.footerContainer}>
                <Feather
                  name="shield"
                  size={14}
                  color="#6B7280"
                  style={styles.footerIcon}
                />
                <Text style={styles.footerText}>
                  {t('trust_footer')}
                </Text>
              </View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}
