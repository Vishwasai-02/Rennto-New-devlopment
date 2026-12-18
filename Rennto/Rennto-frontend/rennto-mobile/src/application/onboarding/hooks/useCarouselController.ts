import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseCarouselControllerProps {
  totalItems: number;
  autoSlideIntervalMs?: number;
  isAutoSlideEnabled?: boolean;
  onComplete?: () => void;
}

export interface UseCarouselControllerResult {
  currentIndex: number;
  isLastItem: boolean;
  isFirstItem: boolean;
  goToIndex: (index: number) => void;
  goToNext: () => void;
  goToPrevious: () => void;
  skipToLast: () => void;
  pauseAutoSlide: () => void;
  resumeAutoSlide: () => void;
}

export function useCarouselController({
  totalItems,
  autoSlideIntervalMs = 3500,
  isAutoSlideEnabled = true,
  onComplete,
}: UseCarouselControllerProps): UseCarouselControllerResult {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const goToIndex = useCallback(
    (index: number) => {
      if (index >= 0 && index < totalItems) {
        setCurrentIndex(index);
      }
    },
    [totalItems]
  );

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev < totalItems - 1) {
        return prev + 1;
      }
      onComplete?.();
      return prev;
    });
  }, [totalItems, onComplete]);

  const goToPrevious = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  const skipToLast = useCallback(() => {
    if (totalItems > 0) {
      setCurrentIndex(totalItems - 1);
    }
  }, [totalItems]);

  const pauseAutoSlide = useCallback(() => {
    setIsPaused(true);
    clearTimer();
  }, [clearTimer]);

  const resumeAutoSlide = useCallback(() => {
    setIsPaused(false);
  }, []);

  useEffect(() => {
    if (!isAutoSlideEnabled || isPaused || totalItems <= 1) {
      clearTimer();
      return;
    }

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev < totalItems - 1) {
          return prev + 1;
        } else {
          clearTimer();
          return prev;
        }
      });
    }, autoSlideIntervalMs);

    return () => clearTimer();
  }, [isAutoSlideEnabled, isPaused, totalItems, autoSlideIntervalMs, clearTimer]);

  return {
    currentIndex,
    isLastItem: currentIndex === totalItems - 1,
    isFirstItem: currentIndex === 0,
    goToIndex,
    goToNext,
    goToPrevious,
    skipToLast,
    pauseAutoSlide,
    resumeAutoSlide,
  };
}
