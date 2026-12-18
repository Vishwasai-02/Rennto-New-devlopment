import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ScrollView,
  Keyboard,
  Platform,
  useWindowDimensions,
  LayoutChangeEvent,
  NativeSyntheticEvent,
  NativeScrollEvent,
  KeyboardEvent,
} from 'react-native';
import { EditProfileFieldKey, computeEditProfileScrollMetrics } from './tenantProfileValidation';

export const useEditProfileScreenScroll = () => {
  const { height: windowHeight } = useWindowDimensions();

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [remainingOverlap, setRemainingOverlap] = useState(0);

  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const currentScrollYRef = useRef(0);
  const scrollViewHeightRef = useRef(0);
  const unshrunkScrollViewHeightRef = useRef(0);
  const cardOffsetYRef = useRef(16);
  const keyboardHeightRef = useRef(0);
  const focusedFieldRef = useRef<EditProfileFieldKey | null>(null);
  const isUserDraggingRef = useRef(false);
  const scrollRafRef = useRef<number | null>(null);
  const scrollTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const fieldLayoutsRef = useRef<
    Partial<Record<EditProfileFieldKey, { y: number; height: number }>>
  >({});

  const clearScheduledScrolls = useCallback(() => {
    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = null;
    }
    scrollTimersRef.current.forEach(clearTimeout);
    scrollTimersRef.current = [];
  }, []);

  const updateRemainingOverlap = useCallback(() => {
    const baseSvHeight = Math.max(
      unshrunkScrollViewHeightRef.current,
      scrollViewHeightRef.current
    );
    const alreadyShrunk = Math.max(0, baseSvHeight - scrollViewHeightRef.current);
    setRemainingOverlap(Math.max(0, keyboardHeightRef.current - alreadyShrunk));
  }, []);

  const scrollToField = useCallback(
    (fieldKey: EditProfileFieldKey, animated = true) => {
      const fieldLayout = fieldLayoutsRef.current[fieldKey];
      const svHeight = scrollViewHeightRef.current;
      if (!fieldLayout || svHeight <= 0 || !scrollViewRef.current) return;

      const { targetScrollY } = computeEditProfileScrollMetrics({
        fieldTop: cardOffsetYRef.current + fieldLayout.y,
        fieldHeight: fieldLayout.height,
        currentScrollY: currentScrollYRef.current,
        scrollViewHeight: svHeight,
        unshrunkScrollViewHeight: unshrunkScrollViewHeightRef.current,
        keyboardHeight: keyboardHeightRef.current,
        windowHeight,
        isInputFocused: focusedFieldRef.current !== null,
      });

      if (targetScrollY !== null) {
        scrollViewRef.current.scrollTo({ y: targetScrollY, animated });
      }
    },
    [windowHeight]
  );

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event: KeyboardEvent) => {
      const nextHeight = event?.endCoordinates?.height ?? 0;
      keyboardHeightRef.current = nextHeight;
      setKeyboardHeight(nextHeight);
      updateRemainingOverlap();

      if (focusedFieldRef.current && !isUserDraggingRef.current) {
        const key = focusedFieldRef.current;
        clearScheduledScrolls();
        const timer = setTimeout(() => {
          if (focusedFieldRef.current === key && !isUserDraggingRef.current) {
            scrollToField(key, true);
          }
        }, 60);
        scrollTimersRef.current.push(timer);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
      setRemainingOverlap(0);
      focusedFieldRef.current = null;
      clearScheduledScrolls();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      clearScheduledScrolls();
    };
  }, [clearScheduledScrolls, scrollToField, updateRemainingOverlap]);

  const handleFieldFocus = useCallback(
    (fieldKey: EditProfileFieldKey) => {
      clearScheduledScrolls();
      focusedFieldRef.current = fieldKey;

      // Scroll immediately only if keyboard is already open; otherwise keyboardDidShow handles it once
      if (keyboardHeightRef.current > 0 && !isUserDraggingRef.current) {
        scrollRafRef.current = requestAnimationFrame(() => {
          scrollRafRef.current = null;
          if (focusedFieldRef.current === fieldKey && !isUserDraggingRef.current) {
            scrollToField(fieldKey, true);
          }
        });
      }
    },
    [clearScheduledScrolls, scrollToField]
  );

  const handleFieldBlur = useCallback((fieldKey: EditProfileFieldKey) => {
    if (focusedFieldRef.current === fieldKey) focusedFieldRef.current = null;
  }, []);

  const handleFieldLayout = useCallback(
    (fieldKey: EditProfileFieldKey, event: LayoutChangeEvent) => {
      const { y, height } = event.nativeEvent.layout;
      const previous = fieldLayoutsRef.current[fieldKey];
      fieldLayoutsRef.current[fieldKey] = { y, height };

      // Keep multiline fields above the keyboard only when height actually grows while typing
      if (
        focusedFieldRef.current === fieldKey &&
        keyboardHeightRef.current > 0 &&
        !isUserDraggingRef.current &&
        previous &&
        height - previous.height >= 12
      ) {
        clearScheduledScrolls();
        scrollRafRef.current = requestAnimationFrame(() => {
          scrollRafRef.current = null;
          scrollToField(fieldKey, true);
        });
      }
    },
    [clearScheduledScrolls, scrollToField]
  );

  const handleScrollViewLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextHeight = event.nativeEvent.layout.height;
      scrollViewHeightRef.current = nextHeight;

      if (keyboardHeightRef.current === 0 && !focusedFieldRef.current) {
        unshrunkScrollViewHeightRef.current = nextHeight;
      } else if (
        focusedFieldRef.current &&
        keyboardHeightRef.current > 0 &&
        !isUserDraggingRef.current
      ) {
        const key = focusedFieldRef.current;
        clearScheduledScrolls();
        scrollRafRef.current = requestAnimationFrame(() => {
          scrollRafRef.current = null;
          scrollToField(key, true);
        });
      }
      updateRemainingOverlap();
    },
    [clearScheduledScrolls, scrollToField, updateRemainingOverlap]
  );

  const handleScrollBeginDrag = useCallback(() => {
    isUserDraggingRef.current = true;
    clearScheduledScrolls();
  }, [clearScheduledScrolls]);

  const handleScrollEndDrag = useCallback(() => {
    isUserDraggingRef.current = false;
  }, []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    currentScrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  const handleFormCardLayout = useCallback((event: LayoutChangeEvent) => {
    cardOffsetYRef.current = event.nativeEvent.layout.y;
  }, []);

  return {
    scrollViewRef,
    keyboardHeight,
    remainingOverlap,
    scrollToField,
    handleFieldFocus,
    handleFieldBlur,
    handleFieldLayout,
    handleScrollViewLayout,
    handleScrollBeginDrag,
    handleScrollEndDrag,
    handleScroll,
    handleFormCardLayout,
  };
};
