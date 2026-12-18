import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { demoOtpNotifier } from '../../services/auth/demoOtpNotifier';
import { useLanguage } from '../../utils/LanguageContext';

export const DemoOtpBanner: React.FC = () => {
  const { t } = useLanguage();
  const [otp, setOtp] = useState<string | null>(() => demoOtpNotifier.getCurrent());
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const unsubscribe = demoOtpNotifier.subscribe((nextOtp) => {
      setOtp(nextOtp);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!otp) return;
    const timer = setTimeout(() => {
      demoOtpNotifier.clear();
    }, 20000);
    return () => clearTimeout(timer);
  }, [otp]);

  if (!otp) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingTop: Math.max(insets.top, 8) }]}
    >
      <View style={styles.popup}>
        <View style={styles.content}>
          <Ionicons name="key-outline" size={16} color="#DDD6FE" />
          <Text style={styles.label}>{t('demo_otp_label')}</Text>
          <Text style={styles.code}>{otp}</Text>
        </View>

        <TouchableOpacity
          onPress={() => demoOtpNotifier.clear()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={16} color="#E9D5FF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 9998,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  popup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4C1D95',
    borderWidth: 1,
    borderColor: '#A78BFA',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    width: '100%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 6,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  label: {
    color: '#EDE9FE',
    fontSize: 13,
    fontWeight: '600',
  },
  code: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 3,
  },
  closeBtn: {
    padding: 2,
  },
});

export default DemoOtpBanner;
