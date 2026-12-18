import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ScrollView,
  Keyboard,
  Platform,
  Dimensions,
  useWindowDimensions,
  LayoutChangeEvent,
  NativeSyntheticEvent,
  NativeScrollEvent,
  KeyboardEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EditProfileFieldKey, computeModalKeyboardOverlap } from './tenantProfileValidation';

export const useEditProfileModalScroll = (visible: boolean, onClose: () => void) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fieldLayoutsRef = useRef<
    Partial<Record<EditProfileFieldKey, { y: number; height: number }>>
  >({});
  const focusedFieldRef = useRef<EditProfileFieldKey | null>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const keyboardHeightRef = useRef(0);
  const scrollViewHeightRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const isUserDraggingRef = useRef(false);
  const [keyboardMetrics, setKeyboardMetrics] = useState({ height: 0, screenY: 0 });
  const [overlayLayout, setOverlayLayout] = useState({ width: 0, height: 0 });
  const [closedOverlaySize, setClosedOverlaySize] = useState({ width: 0, height: 0 });

  const sheetBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 36 : 20);

  const scrollToField = useCallback((fieldKey: EditProfileFieldKey, delay = 80) => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      if (!scrollViewRef.current) return;
      const layout = fieldLayoutsRef.current[fieldKey];
      const scrollViewH = scrollViewHeightRef.current;

      if (!layout || scrollViewH <= 0) {
        if (fieldKey === 'aadhaarNumber' || fieldKey === 'permanentAddress') {
          scrollViewRef.current.scrollToEnd({ animated: true });
        }
        return;
      }

      const currentY = scrollOffsetRef.current;
      const topMargin = 12;
      const bottomClearance =
        fieldKey === 'aadhaarNumber' ? 84 : fieldKey === 'permanentAddress' ? 40 : 28;
      const fieldTop = layout.y;
      const fieldBottom = layout.y + layout.height + bottomClearance;
      const maxTopY = Math.max(0, fieldTop - topMargin);

      let targetY: number | null = null;
      if (fieldBottom > currentY + scrollViewH) {
        targetY = Math.min(Math.max(0, fieldBottom - scrollViewH), maxTopY);
      } else if (fieldTop - topMargin < currentY) {
        targetY = maxTopY;
      }

      if (targetY !== null && Math.abs(targetY - currentY) > 4) {
        scrollViewRef.current.scrollTo({ y: targetY, animated: true });
      }
    }, delay);
  }, []);

  const handleInputFocus = useCallback(
    (fieldKey: EditProfileFieldKey) => {
      focusedFieldRef.current = fieldKey;
      // Wait for keyboard show/layout shrink if keyboard is not yet open,
      // otherwise immediately ensure the focused field is smoothly scrolled into view.
      if (keyboardHeightRef.current > 0) {
        scrollToField(fieldKey, 60);
      }
    },
    [scrollToField]
  );

  const handleModalClose = useCallback(() => {
    Keyboard.dismiss();
    keyboardHeightRef.current = 0;
    scrollOffsetRef.current = 0;
    setKeyboardMetrics({ height: 0, screenY: 0 });
    focusedFieldRef.current = null;
    onClose();
  }, [onClose]);

  const dismissBeforeSave = useCallback(() => {
    Keyboard.dismiss();
    focusedFieldRef.current = null;
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e: KeyboardEvent) => {
      const h = e?.endCoordinates?.height || 0;
      const screenY = e?.endCoordinates?.screenY || 0;
      keyboardHeightRef.current = h;

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      // Defer 1 frame on Android so SOFT_INPUT_ADJUST_RESIZE onLayout arrives first if supported,
      // avoiding a bounce between marginBottom and Dialog window resize.
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        setKeyboardMetrics({ height: h, screenY });
        if (focusedFieldRef.current && !isUserDraggingRef.current) {
          scrollToField(focusedFieldRef.current, 60);
        }
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      focusedFieldRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setKeyboardMetrics({ height: 0, screenY: 0 });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [scrollToField]);

  useEffect(() => {
    if (!visible) {
      keyboardHeightRef.current = 0;
      focusedFieldRef.current = null;
      Keyboard.dismiss();
    }
  }, [visible]);

  const handleFieldLayout = useCallback(
    (fieldKey: EditProfileFieldKey, event: LayoutChangeEvent) => {
      fieldLayoutsRef.current[fieldKey] = {
        y: event.nativeEvent.layout.y,
        height: event.nativeEvent.layout.height,
      };
      if (
        fieldKey === 'permanentAddress' &&
        keyboardHeightRef.current > 0 &&
        focusedFieldRef.current === 'permanentAddress'
      ) {
        scrollToField('permanentAddress', 50);
      }
    },
    [scrollToField]
  );

  const handleOverlayLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setOverlayLayout({ width, height });
    if (height > 0 && keyboardHeightRef.current === 0) {
      setClosedOverlaySize((prev) => {
        if (prev.width !== width) return { width, height };
        return height > prev.height ? { width, height } : prev;
      });
    }
  }, []);

  const handleScrollViewLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextH = event.nativeEvent.layout.height;
      const prevH = scrollViewHeightRef.current;
      scrollViewHeightRef.current = nextH;
      if (
        focusedFieldRef.current &&
        !isUserDraggingRef.current &&
        (keyboardHeightRef.current > 0 || nextH < prevH)
      ) {
        scrollToField(focusedFieldRef.current, 30);
      }
    },
    [scrollToField]
  );

  const handleAddressContentSizeChange = useCallback(() => {
    if (focusedFieldRef.current === 'permanentAddress' && keyboardHeightRef.current > 0) {
      scrollToField('permanentAddress', 30);
    }
  }, [scrollToField]);

  const handleScrollBeginDrag = useCallback(() => {
    isUserDraggingRef.current = true;
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
  }, []);

  const handleScrollEndDrag = useCallback(() => {
    isUserDraggingRef.current = false;
  }, []);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const activeKeyboardHeight = visible ? keyboardMetrics.height : 0;
  const physicalScreenDims = Dimensions.get('screen');
  const physicalScreenHeight =
    windowWidth > windowHeight
      ? Math.min(physicalScreenDims.height, physicalScreenDims.width)
      : Math.max(physicalScreenDims.height, physicalScreenDims.width);
  const remainingKeyboardOverlap = computeModalKeyboardOverlap({
    visible,
    keyboardHeight: keyboardMetrics.height,
    keyboardScreenY: keyboardMetrics.screenY,
    overlayHeight: overlayLayout.height,
    closedOverlayHeight:
      closedOverlaySize.width === overlayLayout.width ? closedOverlaySize.height : 0,
    screenHeight: physicalScreenHeight,
    topInset: insets.top,
    bottomInset: insets.bottom,
    isAndroid: Platform.OS === 'android',
  });
  const topSafeClearance = Platform.OS === 'ios' ? Math.max(insets.top, 44) + 10 : 12;
  const availableContainerH = overlayLayout.height > 0 ? overlayLayout.height : windowHeight;
  const availableSheetMaxHeight = Math.max(
    220,
    availableContainerH - remainingKeyboardOverlap - topSafeClearance
  );

  return {
    scrollViewRef,
    activeKeyboardHeight,
    remainingKeyboardOverlap,
    availableSheetMaxHeight,
    sheetBottomPadding,
    scrollToField,
    handleInputFocus,
    handleModalClose,
    dismissBeforeSave,
    handleFieldLayout,
    handleOverlayLayout,
    handleScrollViewLayout,
    handleAddressContentSizeChange,
    handleScrollBeginDrag,
    handleScrollEndDrag,
    handleScroll,
  };
};
