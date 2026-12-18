import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  ImageBackground,
  ImageSourcePropType,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ASSET_REGISTRY } from '../../../infrastructure/assets/assetRegistry';
import { RenntoLogo } from '../common/RenntoLogo';
import { RENNTO_THEME } from '../../theme/colors';
import { useResponsive } from '../../../utils/responsive';
import { useLanguage } from '../../../utils/LanguageContext';

interface AuthBackgroundWrapperProps {
  title: string;
  subtitle: string;
  onBack?: () => void;
  shiftAmount?: number;
  backgroundSource?: ImageSourcePropType;
  children: React.ReactNode;
}

export const AuthBackgroundWrapper: React.FC<AuthBackgroundWrapperProps> = ({
  title,
  subtitle,
  onBack,
  shiftAmount = -55,
  backgroundSource,
  children,
}) => {
  const insets = useSafeAreaInsets();
  const { isSmallScreen, isShortScreen, safeHorizontal, fontSize } = useResponsive();
  const { t } = useLanguage();
  const baselineHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const isKeyboardOpenRef = useRef(false);
  const shiftY = useRef(new Animated.Value(0)).current;
  const effectiveShift = isShortScreen ? Math.max(shiftAmount, -28) : shiftAmount;
  const shiftAmountRef = useRef(effectiveShift);

  useEffect(() => {
    shiftAmountRef.current = effectiveShift;
  }, [effectiveShift]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      isKeyboardOpenRef.current = true;
      const kbHeight = e?.endCoordinates?.height || 0;
      const base = baselineHeightRef.current;
      const curr = currentHeightRef.current;
      const resizedDelta = base > 0 && curr > 0 ? base - curr : 0;

      let targetShift = shiftAmountRef.current;
      if (Platform.OS === 'android') {
        if (kbHeight > 0 && resizedDelta >= kbHeight * 0.5) {
          // OS already resized the window; only a subtle upward nudge is needed
          targetShift = Math.max(shiftAmountRef.current, -24);
        } else if (kbHeight > 0) {
          // Non-resized edge-to-edge / curved Android window: shift cleanly above keyboard
          targetShift = -Math.min(Math.round(kbHeight * 0.42), Math.abs(shiftAmountRef.current) + 55);
        }
      }

      const duration = Platform.OS === 'ios' ? e?.duration || 250 : 220;
      Animated.timing(shiftY, {
        toValue: targetShift,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    const onHide = (e: any) => {
      isKeyboardOpenRef.current = false;
      const duration = Platform.OS === 'ios' ? e?.duration || 250 : 200;
      Animated.timing(shiftY, {
        toValue: 0,
        duration,
        easing: Easing.out(Easing.cubic),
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

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ImageBackground
        source={backgroundSource || ASSET_REGISTRY.auth_background}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Lavender color theme overlay matching Find Your Perfect Stay */}
        <LinearGradient
          colors={RENNTO_THEME.AUTH_LAVENDER_OVERLAY}
          locations={[0, 0.52, 1]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* Floating Minimal Back Button */}
        {onBack && (
          <Pressable
            onPress={onBack}
            style={[
              styles.floatingBack,
              {
                top: Math.max(insets.top + 8, 20),
                left: Math.max(insets.left + 12, 16),
              },
            ]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={28}
              color="#3B0764"
            />
          </Pressable>
        )}

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flexOne}
        >
          <ScrollView
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              currentHeightRef.current = h;
              if (!isKeyboardOpenRef.current && h > 0) {
                baselineHeightRef.current = h;
              }
            }}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingLeft: Math.max(16, insets.left + safeHorizontal),
                paddingRight: Math.max(16, insets.right + safeHorizontal),
                paddingTop: Math.max(insets.top + (isShortScreen ? 14 : 24), isShortScreen ? 28 : 40),
                paddingBottom: Math.max(insets.bottom + 20, 28),
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Unified Animated Block: Logo, Titles, and Card all shift up together smoothly */}
            <Animated.View
              style={[
                styles.unifiedContentWrapper,
                { transform: [{ translateY: shiftY }] },
              ]}
            >
              {/* Top Circular Brand Logo Badge */}
              <View style={styles.brandBadgeWrapper}>
                <View style={[styles.brandBadge, isShortScreen && { width: 64, height: 64, borderRadius: 32 }]}>
                  <RenntoLogo variant="mark" size="sm" />
                </View>
              </View>

              {/* Screen Titles (Welcome Tenant / Owner) */}
              <Text style={[styles.titleText, { fontSize: fontSize(26) }]}>{title}</Text>
              <Text
                style={[
                  styles.subtitleText,
                  { fontSize: fontSize(14) },
                  isShortScreen && { marginBottom: 14 },
                ]}
              >
                {subtitle}
              </Text>

              {/* Main Interactive Form Card */}
              <View
                style={[
                  styles.cardContainer,
                  isSmallScreen && { paddingHorizontal: 16, borderRadius: 24 },
                  isShortScreen && { paddingTop: 20, paddingBottom: 22 },
                ]}
              >
                {children}
              </View>
            </Animated.View>

            {/* Trust Footer */}
            <View style={styles.trustFooterRow}>
              <MaterialCommunityIcons
                name="shield-check-outline"
                size={16}
                color="#64748B"
              />
              <Text style={styles.trustFooterText}>
                {t('trust_footer') || 'Secure • Fast • Trusted Platform'}
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: RENNTO_THEME.AUTH_LAVENDER_BASE,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  floatingBack: {
    position: 'absolute',
    left: 16,
    zIndex: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unifiedContentWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  brandBadgeWrapper: {
    alignItems: 'center',
    marginBottom: 12,
  },
  brandBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4A00E0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5,
  },
  titleText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#2A0845',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  subtitleText: {
    fontSize: 14,
    color: '#55436E',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    paddingHorizontal: 12,
    lineHeight: 20,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 28,
    shadowColor: '#2A0845',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
    width: '100%',
    maxWidth: 380,
  },
  trustFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    gap: 6,
  },
  trustFooterText: {
    fontSize: 12,
    color: '#55436E',
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
