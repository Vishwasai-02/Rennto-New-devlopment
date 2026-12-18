import React, { useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useResponsive } from '../../../utils/responsive';
import { useLanguage } from '../../../utils/LanguageContext';

interface OtpInputRowProps {
  value: string;
  onChangeOtp: (otp: string) => void;
  onResendOtp: () => void;
  disabled?: boolean;
  countdown?: number;
}

export const OtpInputRow: React.FC<OtpInputRowProps> = ({
  value,
  onChangeOtp,
  onResendOtp,
  disabled = false,
  countdown = 0,
}) => {
  const { isSmallScreen, contentWidth } = useResponsive();
  const { t } = useLanguage();
  const boxSize = isSmallScreen
    ? Math.max(44, Math.min(52, Math.floor((contentWidth - 112) / 4)))
    : 56;
  const inputRefs = [
    useRef<any>(null),
    useRef<any>(null),
    useRef<any>(null),
    useRef<any>(null),
  ];

  const digits = [
    value[0] || '',
    value[1] || '',
    value[2] || '',
    value[3] || '',
  ];

  const handleChangeText = (text: string, index: number) => {
    const clean = text.replace(/\D/g, '');
    if (clean.length > 1) {
      const full = clean.slice(0, 4);
      onChangeOtp(full);
      const nextIdx = Math.min(full.length, 3);
      inputRefs[nextIdx].current?.focus();
      return;
    }

    const newDigits = [...digits];
    newDigits[index] = clean;
    const combined = newDigits.join('');
    onChangeOtp(combined);

    if (clean.length === 1 && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyPress = (e: { nativeEvent: { key: string } }, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {/* 4 OTP Input Boxes (matching Screenshot 2) */}
      <View style={styles.boxesRow}>
        {digits.map((digit, index) => {
          const isFilled = Boolean(digit);
          return (
            <TextInput
              key={index}
              ref={inputRefs[index]}
              value={digit}
              onChangeText={(t) => handleChangeText(t, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              editable={!disabled}
              selectTextOnFocus
              style={[
                styles.otpBox,
                { width: boxSize, height: boxSize },
                isFilled && styles.otpBoxFilled,
              ]}
              testID={`otp-input-${index}`}
            />
          );
        })}
      </View>

      {/* Resend Row (matching Screenshot 2) */}
      <View style={styles.resendRow}>
        <Text style={styles.resendPrompt}>
          {t('wrong_number_or_no_otp') || "Wrong number or didn't receive OTP?"}
        </Text>
        <Pressable
          onPress={onResendOtp}
          disabled={disabled || countdown > 0}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('resend') || 'Resend OTP'}
        >
          <Text
            style={[
              styles.resendButtonText,
              countdown > 0 && styles.resendButtonDisabled,
            ]}
          >
            {countdown > 0 ? `${t('resend_in') || 'Resend in'} ${countdown}s` : t('resend') || 'Resend'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 4,
  },
  otpBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FAFAFA',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
  },
  otpBoxFilled: {
    borderColor: '#7C3AED',
    backgroundColor: '#FFFFFF',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  resendRow: {
    marginTop: 16,
    alignItems: 'flex-start',
    width: '100%',
    paddingHorizontal: 4,
  },
  resendPrompt: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 4,
  },
  resendButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6D28D9',
  },
  resendButtonDisabled: {
    color: '#94A3B8',
  },
});
