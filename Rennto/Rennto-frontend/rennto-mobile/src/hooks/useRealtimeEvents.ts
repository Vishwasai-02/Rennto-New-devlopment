import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { apiClient } from '../services/api/apiClient';
import { queryClient } from '../services/query/queryClient';

interface LiveEventItem {
  id: string;
  eventName: string;
  aggregateType: string;
  aggregateId: string;
  createdAt: string;
}

/**
 * Subscribes to the backend's lightweight O(1) cached live-event feed while the screen
 * is focused and the app is active. Invalidates matching React Query caches immediately
 * when domain events arrive (e.g. PaymentSucceeded, TenantNotificationRequested).
 */
export function useRealtimeEvents(options?: {
  enabled?: boolean;
  intervalMs?: number;
  onEvent?: (events: LiveEventItem[]) => void;
}) {
  const { enabled = true, intervalMs = 4000, onEvent } = options || {};
  const isFocused = useIsFocused();
  const cursorRef = useRef<string>(new Date().toISOString());
  const inFlightRef = useRef(false);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled || !isFocused) return;

    let appState: string = AppState.currentState || 'active';
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      appState = next;
    });

    const checkEvents = async () => {
      if (inFlightRef.current || appState !== 'active') return;
      inFlightRef.current = true;
      try {
        const res: any = await apiClient.get('/events/live/', {
          params: { since: cursorRef.current },
        });
        const payload = res?.data?.data || res?.data;
        const events: LiveEventItem[] = Array.isArray(payload?.events) ? payload.events : [];
        if (payload?.cursor) {
          cursorRef.current = payload.cursor;
        }
        if (events.length > 0) {
          queryClient.invalidateQueries({ queryKey: ['owner-payments'] });
          queryClient.invalidateQueries({ queryKey: ['owner-expenses'] });
          queryClient.invalidateQueries({ queryKey: ['owner-dashboard'] });
          queryClient.invalidateQueries({ queryKey: ['owner-properties'] });
          queryClient.invalidateQueries({ queryKey: ['owner-applications'] });
          queryClient.invalidateQueries({ queryKey: ['owner-visits'] });
          queryClient.invalidateQueries({ queryKey: ['tenant-payments'] });
          queryClient.invalidateQueries({ queryKey: ['tenant-stay'] });
          queryClient.invalidateQueries({ queryKey: ['tenant-home'] });
          queryClient.invalidateQueries({ queryKey: ['tenant-issues'] });
          onEventRef.current?.(events);
        }
      } catch {
        // Silent on transient network errors
      } finally {
        inFlightRef.current = false;
      }
    };

    const timer = setInterval(checkEvents, intervalMs);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled, isFocused, intervalMs]);
}
