import { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  PixelRatio,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Android & cross-device responsive breakpoints (dp).
 * Covers small (320dp), standard (360dp), medium (393dp), large (412dp+), and tablets.
 */
export const BREAKPOINTS = {
  SMALL: 360,
  MEDIUM: 393,
  LARGE: 412,
  TABLET: 600,
} as const;

/** Minimum Material / Android accessible touch target in dp */
export const MIN_TOUCH_TARGET = 48;

const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getWindowDimensionsFallback() {
  return Dimensions.get('window');
}

/**
 * Scale horizontally relative to a 375dp baseline, clamped so 320dp stays legible
 * and 480dp+ / tablets do not over-scale.
 */
export function scaleWidth(size: number, width?: number): number {
  const screenWidth = width ?? getWindowDimensionsFallback().width;
  const ratio = clamp(screenWidth / BASE_WIDTH, 0.85, 1.25);
  return PixelRatio.roundToNearestPixel(size * ratio);
}

/**
 * Scale vertically relative to an 812dp baseline, clamped for short & tall screens.
 */
export function scaleHeight(size: number, height?: number): number {
  const screenHeight = height ?? getWindowDimensionsFallback().height;
  const ratio = clamp(screenHeight / BASE_HEIGHT, 0.82, 1.22);
  return PixelRatio.roundToNearestPixel(size * ratio);
}

/**
 * Gentle horizontal scaling for paddings, radii, icons, and font sizes.
 */
export function moderateScale(
  size: number,
  factor = 0.45,
  width?: number,
): number {
  const scaled = scaleWidth(size, width);
  return PixelRatio.roundToNearestPixel(size + (scaled - size) * factor);
}

/**
 * Responsive typography helper that keeps text crisp and readable across 320dp-480dp+.
 */
export function responsiveFont(size: number, width?: number): number {
  const scaled = moderateScale(size, 0.4, width);
  const minSize = Math.max(10, Math.round(size * 0.86));
  const maxSize = Math.round(size * 1.16);
  return PixelRatio.roundToNearestPixel(clamp(scaled, minSize, maxSize));
}

/** Percentage of screen width */
export function wp(percent: number, width?: number): number {
  const screenWidth = width ?? getWindowDimensionsFallback().width;
  return PixelRatio.roundToNearestPixel((screenWidth * percent) / 100);
}

/** Percentage of screen height */
export function hp(percent: number, height?: number): number {
  const screenHeight = height ?? getWindowDimensionsFallback().height;
  return PixelRatio.roundToNearestPixel((screenHeight * percent) / 100);
}

export interface ResponsiveSpacing {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  screenPadding: number;
}

export function getResponsiveSpacing(width?: number): ResponsiveSpacing {
  const w = width ?? getWindowDimensionsFallback().width;
  const isSmall = w < BREAKPOINTS.SMALL;
  const isLarge = w >= BREAKPOINTS.LARGE;

  return {
    xs: isSmall ? 4 : 4,
    sm: isSmall ? 6 : 8,
    md: isSmall ? 10 : 12,
    lg: isSmall ? 12 : isLarge ? 18 : 16,
    xl: isSmall ? 16 : isLarge ? 24 : 20,
    xxl: isSmall ? 20 : isLarge ? 32 : 24,
    screenPadding: isSmall ? 12 : isLarge ? 20 : 16,
  };
}

/**
 * Computes safe horizontal padding that respects curved edges / landscape cutouts.
 */
export function getSafeHorizontalPadding(
  insets?: Partial<EdgeInsets>,
  width?: number,
): number {
  const base = getResponsiveSpacing(width).screenPadding;
  const insetH = Math.max(insets?.left ?? 0, insets?.right ?? 0);
  return Math.max(base, insetH);
}

/**
 * Standard bottom tab bar height including Android gesture / 3-button nav insets.
 */
export function getBottomNavHeight(insetsBottom = 0, baseHeight = 56): number {
  return baseHeight + Math.max(insetsBottom, 8);
}

export interface ResponsiveInfo {
  width: number;
  height: number;
  insets: EdgeInsets;
  isSmallScreen: boolean;
  isStandardScreen: boolean;
  isMediumScreen: boolean;
  isLargeScreen: boolean;
  isShortScreen: boolean;
  isLandscape: boolean;
  scale: (size: number) => number;
  vScale: (size: number) => number;
  mScale: (size: number, factor?: number) => number;
  fontSize: (size: number) => number;
  wp: (percent: number) => number;
  hp: (percent: number) => number;
  spacing: ResponsiveSpacing;
  safeTop: number;
  safeBottom: number;
  safeHorizontal: number;
  contentWidth: number;
  bottomNavHeight: number;
}

/**
 * Reactive hook for responsive layouts, safe areas, and typography.
 * Updates automatically on window resize, orientation change, or split-screen.
 */
export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const isSmallScreen = width < BREAKPOINTS.SMALL;
    const isStandardScreen =
      width >= BREAKPOINTS.SMALL && width < BREAKPOINTS.MEDIUM;
    const isMediumScreen =
      width >= BREAKPOINTS.MEDIUM && width < BREAKPOINTS.LARGE;
    const isLargeScreen = width >= BREAKPOINTS.LARGE;
    const isShortScreen = height < 700;
    const isLandscape = width > height;
    const spacing = getResponsiveSpacing(width);
    const safeTop = Math.max(insets.top, Platform.OS === 'android' ? 8 : 0);
    const safeBottom = Math.max(insets.bottom, 8);
    const safeHorizontal = getSafeHorizontalPadding(insets, width);
    const contentWidth = Math.max(
      0,
      width - Math.max(insets.left, 0) - Math.max(insets.right, 0),
    );

    return {
      width,
      height,
      insets,
      isSmallScreen,
      isStandardScreen,
      isMediumScreen,
      isLargeScreen,
      isShortScreen,
      isLandscape,
      scale: (size: number) => scaleWidth(size, width),
      vScale: (size: number) => scaleHeight(size, height),
      mScale: (size: number, factor = 0.45) =>
        moderateScale(size, factor, width),
      fontSize: (size: number) => responsiveFont(size, width),
      wp: (percent: number) => wp(percent, width),
      hp: (percent: number) => hp(percent, height),
      spacing,
      safeTop,
      safeBottom,
      safeHorizontal,
      contentWidth,
      bottomNavHeight: getBottomNavHeight(insets.bottom),
    };
  }, [width, height, insets]);
}

export interface KeyboardState {
  isKeyboardVisible: boolean;
  keyboardHeight: number;
}

/**
 * Tracks soft keyboard visibility & height across Gboard, Samsung, and other Android IMEs.
 */
export function useKeyboard(): KeyboardState {
  const [state, setState] = useState<KeyboardState>({
    isKeyboardVisible: false,
    keyboardHeight: 0,
  });

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setState({
        isKeyboardVisible: true,
        keyboardHeight: e.endCoordinates?.height ?? 0,
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setState({
        isKeyboardVisible: false,
        keyboardHeight: 0,
      });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return state;
}
