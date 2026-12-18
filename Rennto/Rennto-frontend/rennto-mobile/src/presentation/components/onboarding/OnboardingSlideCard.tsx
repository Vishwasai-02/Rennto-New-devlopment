import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { OnboardingStep } from '../../../domain/onboarding/entities/OnboardingStep';
import { resolveAsset } from '../../../infrastructure/assets/assetRegistry';
import { RENNTO_THEME } from '../../theme/colors';
import { useResponsive } from '../../../utils/responsive';
import { useLanguage } from '../../../utils/LanguageContext';

const SLIDE_TRANSLATION_KEYS: Record<string, { titleKey: string; subtitleKey: string }> = {
  'slide-stay-smart': {
    titleKey: 'onboarding_slide_1_title',
    subtitleKey: 'onboarding_slide_1_subtitle',
  },
  'slide-stay-control': {
    titleKey: 'onboarding_slide_2_title',
    subtitleKey: 'onboarding_slide_2_subtitle',
  },
  'slide-stay-connected': {
    titleKey: 'onboarding_slide_3_title',
    subtitleKey: 'onboarding_slide_3_subtitle',
  },
};

export interface OnboardingSlideCardProps {
  step: OnboardingStep;
  isActive: boolean;
  cardWidth?: number;
  testID?: string;
}

export const OnboardingSlideCard: React.FC<OnboardingSlideCardProps> = ({
  step,
  isActive,
  cardWidth,
  testID = `onboarding-slide-${step.id}`,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { isSmallScreen, isShortScreen, fontSize, safeHorizontal } = useResponsive();
  const { t } = useLanguage();
  const slideKeys = SLIDE_TRANSLATION_KEYS[step.id];
  const localizedTitle = slideKeys ? t(slideKeys.titleKey) || step.title : step.title;
  const localizedSubtitle = slideKeys ? t(slideKeys.subtitleKey) || step.subtitle : step.subtitle;
  const width = cardWidth ?? windowWidth;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Natural artwork aspect ratio: 682px width by 1024px height
  const naturalImageHeight = Math.round(width * (1024 / 682));
  const containerHeight = Math.round(
    Math.min(windowHeight * (isShortScreen ? 0.44 : 0.50), width * 1.18)
  );

  useEffect(() => {
    if (!isActive) return;
    fadeAnim.setValue(0.3);
    slideAnim.setValue(16);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [isActive, fadeAnim, slideAnim]);

  return (
    <View style={[styles.container, { width }]} testID={testID}>
      {/* Top-aligned image container: guarantees the head and top badges are NEVER cropped */}
      <View style={[styles.imageContainer, { width, height: containerHeight }]}>
        <Image
          source={resolveAsset(step.imageKey)}
          style={{
            width,
            height: naturalImageHeight,
          }}
          resizeMode="cover"
          accessibilityRole="image"
          accessibilityLabel={localizedTitle}
          testID={`${testID}-image`}
        />
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.4)', RENNTO_THEME.WHITE]}
          locations={[0, 0.72, 1.0]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Content section positioned below image with balanced spacing towards footer */}
      <Animated.View
        style={[
          styles.textContainer,
          {
            paddingHorizontal: Math.max(20, safeHorizontal + 8),
            marginTop: isShortScreen ? 12 : 20,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Text
          style={[
            styles.title,
            { fontSize: fontSize(isSmallScreen || isShortScreen ? 25 : 30) },
          ]}
          testID={`${testID}-title`}
        >
          {localizedTitle}
        </Text>
        <Text
          style={[
            styles.subtitle,
            {
              fontSize: fontSize(isSmallScreen ? 13.5 : 15),
              lineHeight: Math.round(fontSize(isSmallScreen ? 13.5 : 15) * 1.5),
            },
          ]}
          testID={`${testID}-subtitle`}
        >
          {localizedSubtitle}
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: RENNTO_THEME.WHITE,
    flex: 1,
  },
  imageContainer: {
    backgroundColor: RENNTO_THEME.WHITE,
    overflow: 'hidden',
    justifyContent: 'flex-start', // ← Anchors image to the top: head and top badges never cropped!
    alignItems: 'center',
  },
  textContainer: {
    width: '100%',
    paddingHorizontal: 32,
    alignItems: 'center',
    marginTop: 20,
    zIndex: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: RENNTO_THEME.PRIMARY,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 15,
    color: RENNTO_THEME.TEXT_SECONDARY,
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: '92%',
  },
});
