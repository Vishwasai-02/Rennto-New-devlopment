import React, { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../navigation/navigation.types';
import { useOnboardingSession } from '../../../application/onboarding/hooks/useOnboardingSession';
import { ASSET_REGISTRY } from '../../../infrastructure/assets/assetRegistry';
import { RoleSelectCard } from '../../components/role-selection/RoleSelectCard';
import { tokenStorage } from '../../../services/storage/tokenStorage';
import { safeSetItem } from '../../../services/storage/asyncStorageSafe';
import { RENNTO_THEME } from '../../theme/colors';
import { useResponsive } from '../../../utils/responsive';
import { LANGUAGE_STORAGE_KEY, useLanguage } from '../../../utils/LanguageContext';
import { LanguageDropdown } from '../../../components/LanguageDropdown';

type Props = NativeStackScreenProps<RootStackParamList, 'RoleSelection'>;

// ─── Inline hero header — only used here, not shared ────────────────────────
const HeroHeader: React.FC<{
  paddingTop: number;
  isSmallDevice: boolean;
  line1Text: string;
  line2Text: string;
  descriptionText: string;
}> = ({
  paddingTop,
  isSmallDevice,
  line1Text,
  line2Text,
  descriptionText,
}) => {
  const line1Opacity = useRef(new Animated.Value(0)).current;
  const line1X = useRef(new Animated.Value(25)).current;
  const line2Opacity = useRef(new Animated.Value(0)).current;
  const line2X = useRef(new Animated.Value(25)).current;
  const accentHeight = useRef(new Animated.Value(0)).current;
  const floatY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(line1Opacity, { toValue: 1, duration: 550, useNativeDriver: true }),
      Animated.timing(line1X, { toValue: 0, duration: 550, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(line2Opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.timing(line2X, { toValue: 0, duration: 600, useNativeDriver: true }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(150),
        Animated.timing(accentHeight, { toValue: isSmallDevice ? 56 : 72, duration: 700, useNativeDriver: false }),
      ]),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -6,
          duration: 2500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 2500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [line1Opacity, line1X, line2Opacity, line2X, accentHeight, floatY, isSmallDevice]);

  return (
    <Animated.View
      style={[
        styles.heroSection,
        { paddingTop },
        isSmallDevice && { paddingHorizontal: 24, paddingBottom: 10 },
        { transform: [{ translateY: floatY }] },
      ]}
    >
      <View style={styles.heroRow}>
        <Animated.View style={[styles.accentBar, { height: accentHeight }]} />
        <View>
          <Animated.Text
            style={[
              styles.line1,
              isSmallDevice && { fontSize: 26 },
              { opacity: line1Opacity, transform: [{ translateX: line1X }] },
            ]}
          >
            {line1Text}
          </Animated.Text>
          <Animated.Text
            style={[
              styles.line2,
              isSmallDevice && { fontSize: 34, marginTop: 4 },
              { opacity: line2Opacity, transform: [{ translateX: line2X }] },
            ]}
          >
            {line2Text}
          </Animated.Text>
        </View>
      </View>
      <Text style={[styles.heroDescription, isSmallDevice && { marginTop: 12, fontSize: 13, lineHeight: 18 }]}>
        {descriptionText}
      </Text>
    </Animated.View>
  );
};

// ─── Main Screen ─────────────────────────────────────────────────────────────
export const RoleSelectionScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { isSmallScreen, isShortScreen, safeHorizontal } = useResponsive();
  const isSmallDevice = windowHeight < 740 || isSmallScreen || isShortScreen;
  const { selectRole, resetOnboarding } = useOnboardingSession();
  const { language, t } = useLanguage();
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslate = useRef(new Animated.Value(80)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.sequence([
        Animated.delay(800),
        Animated.timing(cardOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.delay(800),
        Animated.spring(cardTranslate, { toValue: 0, friction: 7, tension: 40, useNativeDriver: true }),
      ]),
    ]).start();
  }, [cardOpacity, cardTranslate]);

  const handleSelectRole = useCallback(
    async (role: 'owner' | 'tenant') => {
      await selectRole(role);
      if (role === 'tenant') {
        navigation.navigate('TenantAuth');
      } else {
        navigation.navigate('OwnerAuth');
      }
    },
    [selectRole, navigation]
  );

  const handleClearCacheX = useCallback(async () => {
    const activeLanguage = language;
    try {
      await tokenStorage.clearTokens();
    } catch {
      // silent
    }
    try {
      await AsyncStorage.clear();
      await safeSetItem(LANGUAGE_STORAGE_KEY, activeLanguage, { optional: true });
    } catch {
      // silent
    }
    try {
      await resetOnboarding();
    } catch {
      // silent
    }
    // Navigate straight to the Onboarding start screen fresh
    navigation.reset({
      index: 0,
      routes: [{ name: 'Onboarding' }],
    });
  }, [language, resetOnboarding, navigation]);

  return (
    <View style={styles.container} testID="role-selection-screen">
      {/* Light pastel background image matching Auth screens */}
      <StatusBar style="dark" />

      <View style={styles.heroBackgroundLayer} pointerEvents="none">
        <Image
          source={ASSET_REGISTRY.auth_background}
          style={styles.heroBackgroundImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={[
            'rgba(245, 243, 255, 0.72)',
            'rgba(237, 233, 254, 0.28)',
            'rgba(221, 214, 254, 0.05)',
          ]}
          start={{ x: 0, y: 0.2 }}
          end={{ x: 1, y: 0.7 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['transparent', 'rgba(221, 214, 254, 0.85)', '#DDD6FE']}
          locations={[0.78, 0.92, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Top right controls: cacheX + Language dropdown */}
      <View
        style={[
          styles.topRightControls,
          {
            top: Math.max(insets.top + 8, 24),
            right: Math.max(insets.right + 12, 16),
          },
        ]}
      >
        <Pressable
          onPress={handleClearCacheX}
          style={styles.topCacheXBtn}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('clear_cache_restart') || 'Clear cache and restart'}
        >
          <Ionicons name="trash-outline" size={13} color="#EF4444" style={{ marginRight: 4 }} />
          <Text style={styles.topCacheXText}>{t('clear_cache')}</Text>
        </Pressable>

        <LanguageDropdown testID="role-selection-language-dropdown" />
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <HeroHeader
          paddingTop={Math.max(insets.top + 16, isSmallDevice ? 36 : 50)}
          isSmallDevice={isSmallDevice}
          line1Text={t('find_your') || 'FIND YOUR'}
          line2Text={t('perfect_stay') || 'PERFECT STAY'}
          descriptionText={
            t('hero_desc') ||
            'Discover curated properties with seamless experience and premium comfort.'
          }
        />

        <Animated.View
          style={[
            styles.bottomCard,
            {
              paddingHorizontal: Math.max(20, safeHorizontal + 8),
              paddingTop: isSmallDevice ? 24 : 36,
              paddingBottom: Math.max(insets.bottom + 14, 20),
              opacity: cardOpacity,
              transform: [{ translateY: cardTranslate }],
            },
          ]}
          testID="role-bottom-card"
        >
          <Text style={[styles.cardBadge, isSmallDevice && { fontSize: 16, marginBottom: 6 }]} testID="role-card-badge">
            {t('get_started_caps') || 'GET STARTED'}
          </Text>
          <Text
            style={[styles.cardSubtitle, isSmallDevice && { fontSize: 13, lineHeight: 18, marginBottom: 18 }]}
            testID="role-card-subtitle"
          >
            {t('role_desc') || 'List your property or explore your next home — all in one smart platform.'}
          </Text>

          <RoleSelectCard
            title={t('continue_owner') || 'Continue as Owner'}
            icon="shield-home"
            onPress={() => handleSelectRole('owner')}
            testID="role-owner-btn"
          />
          <RoleSelectCard
            title={t('continue_tenant') || 'Continue as Tenant'}
            icon="account"
            onPress={() => handleSelectRole('tenant')}
            testID="role-tenant-btn"
          />

          <View style={styles.trustFooterContainer}>
            <Ionicons name="shield-checkmark" size={14} color="#10B981" style={{ marginRight: 6 }} />
            <Text
              style={styles.trustFooter}
              testID="role-trust-footer"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {t('trust_footer') || 'Secure · Fast · Trusted Platform'}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#DDD6FE',
  },
  heroBackgroundLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '66%',
    overflow: 'hidden',
  },
  heroBackgroundImage: {
    width: '100%',
    height: '100%',
  },
  heroSection: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 20,
    minHeight: 180,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accentBar: {
    width: 5,
    backgroundColor: RENNTO_THEME.PRIMARY,
    marginRight: 18,
    borderRadius: 6,
  },
  line1: {
    fontSize: 32,
    fontWeight: '600',
    color: '#4C1D95',
    letterSpacing: 1.5,
  },
  line2: {
    fontSize: 42,
    fontWeight: '800',
    color: '#2A0845',
    marginTop: 6,
    letterSpacing: 2,
  },
  heroDescription: {
    marginTop: 22,
    fontSize: 15,
    fontWeight: '500',
    color: '#55436E',
    lineHeight: 23,
    maxWidth: '85%',
  },
  bottomCard: {
    backgroundColor: RENNTO_THEME.WHITE,
    paddingHorizontal: 28,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 12,
  },
  cardBadge: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    color: RENNTO_THEME.PRIMARY,
    marginBottom: 8,
    letterSpacing: 1,
  },
  cardSubtitle: {
    textAlign: 'center',
    color: RENNTO_THEME.TEXT_SECONDARY,
    marginBottom: 24,
    fontSize: 14,
    lineHeight: 21,
  },
  trustFooterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingVertical: 4,
  },
  trustFooter: {
    fontSize: 12,
    fontWeight: '600',
    color: RENNTO_THEME.TEXT_MUTED,
    letterSpacing: 0.3,
  },
  topRightControls: {
    position: 'absolute',
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topCacheXBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  topCacheXText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EF4444',
    letterSpacing: 0.5,
  },
});

export default RoleSelectionScreen;
