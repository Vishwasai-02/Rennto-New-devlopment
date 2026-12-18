import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { tokenStorage } from '../services/storage/tokenStorage';

export interface UseSilentLiveSyncOptions<T> {
  /** Async function to fetch latest data silently */
  fetcher: () => Promise<T>;
  /** Callback triggered only when data arrives or changes */
  onData?: (data: T) => void;
  /** Polling interval in milliseconds (default: 8000ms) */
  intervalMs?: number;
  /** Whether the sync engine is active (default: true) */
  enabled?: boolean;
  /** Screen focus state (from useIsFocused(); default: true) */
  isFocused?: boolean;
  /** Whether authentication is required (default: false unless requiredRole is set) */
  requireAuth?: boolean;
  /** Restrict to specific role ('TENANT' | 'OWNER') to avoid 403 errors */
  requiredRole?: 'TENANT' | 'OWNER';
  /** Custom comparator to determine if data actually changed */
  compareFn?: (prev: T | null, next: T) => boolean;
}

/**
 * Universal Zero-Disturbance Silent Live Sync Hook
 *
 * Runs silently in the background only when:
 * - User is actively on that specific screen (isFocused === true)
 * - User is authenticated (when requiredRole or requireAuth is specified)
 * - User has the required role (prevents 403 Forbidden errors)
 * - App is active (auto-pauses when phone is locked or app is minimized)
 *
 * Provides triggerSync() for instant refresh on user actions (e.g. Book, Approve, Pay)
 */
export function useSilentLiveSync<T>({
  fetcher,
  onData,
  intervalMs = 8000,
  enabled = true,
  isFocused = true,
  requireAuth = false,
  requiredRole,
  compareFn,
}: UseSilentLiveSyncOptions<T>) {
  const isFetchingRef = useRef(false);
  const prevDataRef = useRef<T | null>(null);
  const appStateRef = useRef<AppStateStatus>((AppState.currentState as AppStateStatus) || 'active');

  // Monitor AppState to automatically sleep when phone locks or app minimizes
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      appStateRef.current = nextAppState;
    });
    return () => {
      subscription.remove();
    };
  }, []);

  const runSync = useCallback(async () => {
    // 1. Guard against inactive screens or minimized app
    if (!enabled || !isFocused || appStateRef.current !== 'active' || isFetchingRef.current) {
      return;
    }

    // 2. Auth & role check (if required)
    if (requiredRole || requireAuth) {
      try {
        const token = await tokenStorage.getAccessToken();
        if (!token) {
          return; // Not logged in -> 0 network calls
        }

        if (requiredRole) {
          const activeRole = await tokenStorage.getActiveRole();
          if (activeRole && activeRole.toUpperCase() !== requiredRole.toUpperCase()) {
            return; // Wrong role for this endpoint -> skip
          }
        }
      } catch {
        return;
      }
    }

    isFetchingRef.current = true;
    try {
      const freshData = await fetcher();
      if (freshData !== undefined && freshData !== null) {
        let hasChanged = true;
        if (compareFn && prevDataRef.current !== null) {
          hasChanged = compareFn(prevDataRef.current, freshData);
        } else if (prevDataRef.current !== null) {
          try {
            hasChanged = JSON.stringify(prevDataRef.current) !== JSON.stringify(freshData);
          } catch {
            hasChanged = true;
          }
        }

        if (hasChanged) {
          prevDataRef.current = freshData;
          onData?.(freshData);
        }
      }
    } catch {
      // 100% silent on network glitches to avoid screen disturbance
    } finally {
      isFetchingRef.current = false;
    }
  }, [enabled, isFocused, requiredRole, fetcher, onData, compareFn]);

  // Screen focus & interval lifecycle
  useEffect(() => {
    if (!enabled || !isFocused) return;

    // Run once immediately when entering the screen
    runSync();

    // Gentle polling interval while user stays on screen
    const timer = setInterval(() => {
      runSync();
    }, intervalMs);

    // Stop timer immediately when leaving the screen
    return () => {
      clearInterval(timer);
    };
  }, [enabled, isFocused, intervalMs, runSync]);

  return {
    triggerSync: runSync,
    forceSync: runSync,
  };
}

export default useSilentLiveSync;

