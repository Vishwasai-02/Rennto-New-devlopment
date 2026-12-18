import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/navigation.types';
import { AuthBackgroundWrapper } from '../../components/auth/AuthBackgroundWrapper';
import { useLanguage } from '../../../utils/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerRegistration'>;

export const OwnerRegistrationScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useLanguage();
  const phone = route.params?.phone || '';

  return (
    <AuthBackgroundWrapper
      title={t('welcome_owner')}
      subtitle={t('owner_reg_subtitle')}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.iconCircleWrapper}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons
            name="storefront-outline"
            size={36}
            color="#6D28D9"
          />
        </View>
      </View>

      <View style={styles.badgeRow}>
        <Text style={styles.badgeText}>{t('coming_soon_caps')}</Text>
      </View>

      <Text style={styles.mainTitle}>{t('owner_registration_title')}</Text>
      <Text style={styles.description}>
        {t('owner_reg_coming_soon_desc')}
        {phone ? `\n\n${t('owner_reg_notify_phone', { phone })}` : ''}
      </Text>

      <Pressable
        onPress={() => navigation.navigate('RoleSelection')}
        style={({ pressed }) => [
          styles.buttonWrapper,
          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        ]}
      >
        <LinearGradient
          colors={['#6D28D9', '#9333EA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.8 }}
          style={styles.gradientBtn}
        >
          <Text style={styles.btnText}>{t('back_to_home')}</Text>
        </LinearGradient>
      </Pressable>
    </AuthBackgroundWrapper>
  );
};

const styles = StyleSheet.create({
  iconCircleWrapper: {
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    alignItems: 'center',
    marginBottom: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 1.2,
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  buttonWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradientBtn: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
