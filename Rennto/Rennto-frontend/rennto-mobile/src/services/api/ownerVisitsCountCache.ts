import apiClient from './apiClient';
import { onAuthExpired, onOwnerSessionReset, tokenStorage } from '../storage/tokenStorage';
import {
  OwnerVisitCounts,
  computeOwnerVisitCounts,
  extractOwnerVisitsList,
} from './ownerNotificationUtils';

const EMPTY_COUNTS: OwnerVisitCounts = {
  upcoming: 0,
  total: 0,
  hasLoaded: false,
};

let cachedVisitCounts: OwnerVisitCounts = { ...EMPTY_COUNTS };
let inFlightVisitsRefresh: Promise<OwnerVisitCounts> | null = null;
const listeners = new Set<(counts: OwnerVisitCounts) => void>();

function notifyListeners(): void {
  const snapshot = { ...cachedVisitCounts };
  listeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Ignore UI listener failures
    }
  });
}

function updateCachedCounts(next: OwnerVisitCounts): OwnerVisitCounts {
  const changed =
    cachedVisitCounts.upcoming !== next.upcoming ||
    cachedVisitCounts.total !== next.total ||
    cachedVisitCounts.hasLoaded !== next.hasLoaded;
  cachedVisitCounts = { ...next };
  if (changed) {
    notifyListeners();
  }
  return cachedVisitCounts;
}

/** Returns the latest known owner scheduled visit counts. */
export function getCachedOwnerVisitCounts(): OwnerVisitCounts {
  return { ...cachedVisitCounts };
}

/** Subscribes to owner scheduled visit count updates. */
export function subscribeOwnerVisitsCount(
  listener: (counts: OwnerVisitCounts) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Updates cached owner scheduled visit counts from an already-fetched visit list. */
export function setOwnerVisitsFromList(visits: Array<{ status?: string | null }>): OwnerVisitCounts {
  return updateCachedCounts(computeOwnerVisitCounts(visits, true));
}

/** Updates cached owner scheduled visit counts directly from an API response payload. */
export function setOwnerVisitsFromResponse(payload: any): OwnerVisitCounts {
  return setOwnerVisitsFromList(extractOwnerVisitsList(payload));
}

/** Clears cached owner visit counts on owner logout or expiration. */
export function clearOwnerVisitsCountCache(): void {
  inFlightVisitsRefresh = null;
  updateCachedCounts({ ...EMPTY_COUNTS });
}

/** Silently refreshes upcoming and total scheduled visit counts for authenticated owners. */
export async function refreshOwnerScheduledVisitsCount(propertyCode?: string): Promise<OwnerVisitCounts> {
  if (inFlightVisitsRefresh) {
    return inFlightVisitsRefresh;
  }

  inFlightVisitsRefresh = (async () => {
    try {
      const token = await tokenStorage.getAccessToken();
      const activeRole = await tokenStorage.getActiveRole();
      if (!token || !activeRole || activeRole.toUpperCase() !== 'OWNER') {
        return getCachedOwnerVisitCounts();
      }

      const params =
        propertyCode && String(propertyCode).startsWith('PRP-')
          ? { property_code: String(propertyCode) }
          : undefined;
      const res = await apiClient.get('/owners/visits/', { params });
      return setOwnerVisitsFromResponse(res.data);
    } catch {
      return getCachedOwnerVisitCounts();
    } finally {
      inFlightVisitsRefresh = null;
    }
  })();

  return inFlightVisitsRefresh;
}

onOwnerSessionReset(() => {
  clearOwnerVisitsCountCache();
});

onAuthExpired((expiredRole) => {
  if (!expiredRole || expiredRole === 'OWNER') {
    clearOwnerVisitsCountCache();
  }
});
