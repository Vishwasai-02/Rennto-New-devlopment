import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/navigation.types';
import { RenntoLogo } from '../../components/common/RenntoLogo';
import { useOnboardingSession } from '../../../application/onboarding/hooks/useOnboardingSession';
import { resolveInitialSession } from '../../../services/auth/sessionManager';
import { RENNTO_THEME } from '../../theme/colors';
import { useResponsive } from '../../../utils/responsive';
import { useLanguage } from '../../../utils/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { session, isLoading, initialRoute } = useOnboardingSession();
  const { fontSize, safeBottom, safeHorizontal } = useResponsive();
  const { t } = useLanguage();
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Seamlessly hide native splash screen once the React Native UI has mounted
    ExpoSplashScreen.hideAsync().catch(() => {});

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, opacityAnim]);

  useEffect(() => {
    if (isLoading) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const resolved = await resolveInitialSession();
        if (cancelled) return;
        if (resolved.isAuthenticated) {
          navigation.replace(resolved.initialRoute);
          return;
        }
      } catch {
        // Fall back to standard onboarding route when unauthenticated
      }
      if (cancelled) return;
      const needsOnboarding =
        !session.hasCompletedGeneralOnboarding || session.selectedRole.isGuest();
      navigation.replace(needsOnboarding ? 'Onboarding' : initialRoute);
    }, 1200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isLoading, session, initialRoute, navigation]);

  const taglineText = t('splash_tagline') || 'A better way to find and manage your space.';
  const footerLabel = t('splash_footer') || 'SECURE · VERIFIED · DIGITAL';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']} testID="splash-screen" accessible={false}>
      {/* Native white screen with dark status bar icons */}
      <StatusBar style="dark" />

      <Animated.View
        style={[
          styles.contentWrapper,
          { paddingHorizontal: Math.max(24, safeHorizontal), opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.logoContainer} testID="splash-logo-container">
          <RenntoLogo variant="full" size="xl" testID="splash-logo" />
        </View>
        <Text
          style={[styles.tagline, { fontSize: fontSize(16) }]}
          testID="splash-tagline"
          accessibilityLabel={taglineText}
        >
          {taglineText}
        </Text>
      </Animated.View>

      <Text
        style={[styles.footerText, { bottom: Math.max(24, safeBottom + 16), fontSize: fontSize(12) }]}
        testID="splash-footer"
        accessibilityLabel={footerLabel}
      >
        {footerLabel}
      </Text>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: RENNTO_THEME.WHITE,
  },
  contentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  tagline: {
    fontSize: 16,
    color: RENNTO_THEME.TEXT_SECONDARY,
    fontWeight: '600',
    letterSpacing: 0.5,
    textAlign: 'center',
    marginTop: 10,
  },
  footerText: {
    position: 'absolute',
    bottom: 40,
    fontSize: 12,
    color: RENNTO_THEME.TEXT_MUTED,
    fontWeight: '500',
    letterSpacing: 0.8,
  },
});
