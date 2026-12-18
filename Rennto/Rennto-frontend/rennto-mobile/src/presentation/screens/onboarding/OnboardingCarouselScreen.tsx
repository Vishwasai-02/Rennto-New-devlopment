import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/navigation.types';
import { onboardingConfigLoader } from '../../../infrastructure/config/OnboardingConfigLoader';
import { useOnboardingSession } from '../../../application/onboarding/hooks/useOnboardingSession';
import { OnboardingSlideCard } from '../../components/onboarding/OnboardingSlideCard';
import { PaginationDots } from '../../components/common/PaginationDots';
import { GradientCTAButton } from '../../components/common/GradientCTAButton';
import { RENNTO_THEME } from '../../theme/colors';
import { useResponsive } from '../../../utils/responsive';
import { useLanguage } from '../../../utils/LanguageContext';
import { LanguageDropdown } from '../../../components/LanguageDropdown';

const AUTO_SLIDE_MS = 3000;

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

export const OnboardingCarouselScreen: React.FC<Props> = ({ navigation }) => {
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { isShortScreen, safeHorizontal } = useResponsive();
  const { t } = useLanguage();
  const steps = useMemo(() => onboardingConfigLoader.getStepsByFlow('general'), []);
  const labels = useMemo(() => onboardingConfigLoader.getNavigationLabels(), []);
  const { completeGeneralOnboarding } = useOnboardingSession();

  const [currentIndex, setCurrentIndex] = useState(0);
  const currentIndexRef = useRef(0);
  const isLangDropdownOpenRef = useRef(false);
  const flatListRef = useRef<FlatList>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isLastItem = currentIndex === steps.length - 1;


  const stopAutoSlide = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const goToSlide = useCallback(
    (index: number, animated = true) => {
      if (index < 0 || index >= steps.length) return;
      currentIndexRef.current = index;
      setCurrentIndex(index);
      try {
        flatListRef.current?.scrollToIndex({ index, animated });
      } catch {
        flatListRef.current?.scrollToOffset({ offset: index * screenWidth, animated });
      }
    },
    [steps.length, screenWidth]
  );

  const startAutoSlide = useCallback(() => {
    stopAutoSlide();
    if (isLangDropdownOpenRef.current) return;
    timerRef.current = setInterval(() => {
      const next = currentIndexRef.current + 1;
      if (next < steps.length) {
        goToSlide(next, true);
        if (next === steps.length - 1) stopAutoSlide();
      } else {
        stopAutoSlide();
      }
    }, AUTO_SLIDE_MS);
  }, [steps.length, stopAutoSlide, goToSlide]);

  const handleLanguageDropdownOpenChange = useCallback(
    (isOpen: boolean) => {
      isLangDropdownOpenRef.current = isOpen;
      if (isOpen) {
        stopAutoSlide();
      } else if (currentIndexRef.current < steps.length - 1) {
        startAutoSlide();
      }
    },
    [startAutoSlide, steps.length, stopAutoSlide]
  );

  useEffect(() => {
    startAutoSlide();
    return stopAutoSlide;
  }, [startAutoSlide, stopAutoSlide]);

  const handleFinish = useCallback(async () => {
    stopAutoSlide();
    await completeGeneralOnboarding();
    navigation.replace('RoleSelection');
  }, [completeGeneralOnboarding, navigation, stopAutoSlide]);

  const handleNext = useCallback(() => {
    const next = currentIndexRef.current + 1;
    if (next < steps.length) {
      goToSlide(next, true);
      next < steps.length - 1 ? startAutoSlide() : stopAutoSlide();
    } else {
      handleFinish();
    }
  }, [steps.length, goToSlide, startAutoSlide, stopAutoSlide, handleFinish]);

  const handleSkip = useCallback(() => {
    goToSlide(steps.length - 1, true);
    stopAutoSlide();
  }, [steps.length, goToSlide, stopAutoSlide]);

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const newIndex = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
      if (newIndex >= 0 && newIndex < steps.length) {
        currentIndexRef.current = newIndex;
        setCurrentIndex(newIndex);
        newIndex < steps.length - 1 ? startAutoSlide() : stopAutoSlide();
      }
    },
    [steps.length, screenWidth, startAutoSlide, stopAutoSlide]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']} testID="onboarding-screen">
      <RNStatusBar barStyle="dark-content" />
      <StatusBar style="dark" />
      <View
        style={[
          styles.topRightLanguageWrap,
          {
            top: Math.max(insets.top + 10, 18),
            right: Math.max(insets.right + 14, 16),
          },
        ]}
      >
        <LanguageDropdown
          testID="onboarding-language-dropdown"
          onOpenChange={handleLanguageDropdownOpenChange}
        />
      </View>
      <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={steps}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          keyExtractor={(item) => item.id}
          testID="onboarding-carousel-list"
          renderItem={({ item, index }) => (
            <OnboardingSlideCard
              step={item}
              isActive={index === currentIndex}
              cardWidth={screenWidth}
              testID={`onboarding-slide-${index}`}
            />
          )}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          snapToInterval={screenWidth}
          snapToAlignment="center"
          decelerationRate="fast"
          onScrollBeginDrag={stopAutoSlide}
          onScrollEndDrag={startAutoSlide}
          onMomentumScrollEnd={onMomentumScrollEnd}
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              flatListRef.current?.scrollToIndex({ index: info.index, animated: true });
            }, 60);
          }}
          getItemLayout={(_, index) => ({
            length: screenWidth,
            offset: screenWidth * index,
            index,
          })}
        />

        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: Math.max(20, safeHorizontal + 8),
              paddingBottom: isShortScreen ? 14 : 24,
            },
          ]}
          testID="onboarding-footer"
        >
          <View style={[styles.dotsWrapper, isShortScreen && { marginBottom: 16 }]} testID="onboarding-dots-container">
            <PaginationDots
              total={steps.length}
              activeIndex={currentIndex}
              activeColor={RENNTO_THEME.PRIMARY}
              inactiveColor="#E0E0E0"
            />
          </View>

          <View style={styles.navigationRow}>
            {isLastItem ? (
              <GradientCTAButton
                title={t('get_started') || labels.getStarted}
                onPress={handleFinish}
                colors={RENNTO_THEME.BRAND_GRADIENT}
                testID="onboarding-get-started-btn"
                accessibilityLabel={t('get_started') || labels.getStarted}
              />
            ) : (
              <>
                <Pressable
                  onPress={handleSkip}
                  style={styles.skipButton}
                  accessibilityRole="button"
                  accessibilityLabel="Skip to end of walkthrough"
                  testID="onboarding-skip-btn"
                >
                  <Text style={styles.skipText}>{t('skip') || labels.skip}</Text>
                </Pressable>

                <Pressable
                  onPress={handleNext}
                  style={styles.nextButton}
                  accessibilityRole="button"
                  accessibilityLabel="Next slide"
                  testID="onboarding-next-btn"
                >
                  <Text style={styles.nextText}>{t('next') || labels.next}</Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={20}
                    color={RENNTO_THEME.PRIMARY}
                  />
                </Pressable>
              </>
            )}
          </View>

        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: RENNTO_THEME.WHITE,
  },
  topRightLanguageWrap: {
    position: 'absolute',
    zIndex: 50,
  },
  container: {
    flex: 1,
    backgroundColor: RENNTO_THEME.WHITE,
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 10,
    paddingBottom: 36,
    backgroundColor: RENNTO_THEME.WHITE,
  },
  dotsWrapper: {
    marginBottom: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navigationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  skipButton: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  skipText: {
    color: RENNTO_THEME.TEXT_SECONDARY,
    fontSize: 14,
    fontWeight: '600',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  nextText: {
    color: RENNTO_THEME.PRIMARY,
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
  },
});
