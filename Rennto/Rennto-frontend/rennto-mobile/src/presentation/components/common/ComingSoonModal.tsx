import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  Pressable,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RENNTO_THEME } from '../../theme/colors';
import { useLanguage } from '../../../utils/LanguageContext';

interface ComingSoonModalProps {
  visible: boolean;
  title?: string;
  description?: string;
  badge?: string;
  onClose: () => void;
}

export const ComingSoonModal: React.FC<ComingSoonModalProps> = ({
  visible,
  title,
  description,
  badge,
  onClose,
}) => {
  const { t } = useLanguage();
  const displayTitle = title ?? t('coming_soon');
  const displayDescription = description ?? t('coming_soon_feature_desc');
  const displayBadge = badge ?? t('feature_preview_badge');
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Top Decorative Icon */}
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons
              name="rocket-launch-outline"
              size={36}
              color={RENNTO_THEME.PRIMARY}
            />
          </View>

          {displayBadge ? <Text style={styles.badgeText}>{displayBadge}</Text> : null}

          <Text style={styles.titleText}>{displayTitle}</Text>
          <Text style={styles.descText}>{displayDescription}</Text>

          <Pressable
            onPress={onClose}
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
              <Text style={styles.btnText}>{t('got_it')}</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 28,
    alignItems: 'center',
    shadowColor: '#4A00E0',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  titleText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 10,
  },
  descText: {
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
    paddingVertical: 14,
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
