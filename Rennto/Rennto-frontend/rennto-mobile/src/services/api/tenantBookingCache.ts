import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthExpired, onTenantSessionReset, tokenStorage } from '../storage/tokenStorage';

const CACHE_STORAGE_KEY = '@rennto:tenant_booking_cache_v1';

let cachedJoiningRequests: any[] = [];
let hasLoadedJoiningRequestsFlag = false;
let cachedScheduledVisits: any[] = [];
let hasLoadedScheduledVisitsFlag = false;
let hydrationPromise: Promise<void> | null = null;
const cacheListeners = new Set<() => void>();

export function normalizeJoiningStatus(status?: string | null): string {
  const raw = String(status || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (lower === 'approved') return 'Approved';
  if (lower === 'pending') return 'Pending';
  if (lower === 'rejected') return 'Rejected';
  if (lower === 'withdrawn') return 'Withdrawn';
  return raw;
}

export function extractPropertyIdentifiers(property: any): {
  propIds: string[];
  propTitle: string;
} {
  if (!property) return { propIds: [], propTitle: '' };
  const propIds = [
    property.id,
    property.propertyId,
    property.propertyCode,
    property.raw?.id,
    property.raw?.property_code,
    property.raw?.propertyCode,
  ]
    .filter(Boolean)
    .map((val) => String(val).trim());

  const propTitle = String(property.title || property.name || property.propertyName || '')
    .trim()
    .toLowerCase();

  return { propIds, propTitle };
}

function isItemForProperty(item: any, propIds: string[], propTitle: string): boolean {
  if (!item || (propIds.length === 0 && !propTitle)) return false;
  const itemPropId = String(item.propertyId || '').trim();
  const itemPropCode = String(item.propertyCode || '').trim();
  const itemTitle = String(item.propertyName || item.propertyTitle || '').trim().toLowerCase();
  return (
    (Boolean(itemPropId) && propIds.includes(itemPropId)) ||
    (Boolean(itemPropCode) && propIds.includes(itemPropCode)) ||
    (Boolean(propTitle) && Boolean(itemTitle) && itemTitle === propTitle)
  );
}

/**
 * Finds the active (Approved first, then Pending) joining request for a given property.
 */
export function findMatchingJoiningRequestForProperty(requests: any[], property: any): any | null {
  if (!Array.isArray(requests) || requests.length === 0 || !property) return null;
  const { propIds, propTitle } = extractPropertyIdentifiers(property);
  if (propIds.length === 0 && !propTitle) return null;

  const activeMatches = requests.filter((r) => {
    const normStatus = normalizeJoiningStatus(r?.status);
    return (
      normStatus !== 'Withdrawn' &&
      normStatus !== 'Rejected' &&
      isItemForProperty(r, propIds, propTitle)
    );
  });

  if (activeMatches.length === 0) return null;

  const match =
    activeMatches.find((r) => normalizeJoiningStatus(r?.status) === 'Approved') ||
    activeMatches.find((r) => normalizeJoiningStatus(r?.status) === 'Pending') ||
    activeMatches[0];

  const normalizedStatus = normalizeJoiningStatus(match?.status);
  return normalizedStatus && normalizedStatus !== match?.status
    ? { ...match, status: normalizedStatus }
    : match;
}

/**
 * Finds the latest scheduled visit matching a property.
 */
export function findMatchingVisitForProperty(visits: any[], property: any): any | null {
  if (!Array.isArray(visits) || visits.length === 0 || !property) return null;
  const { propIds, propTitle } = extractPropertyIdentifiers(property);
  if (propIds.length === 0 && !propTitle) return null;
  return visits.find((v) => isItemForProperty(v, propIds, propTitle)) || null;
}

function stripOversizedBlobs(item: any): any {
  if (!item || typeof item !== 'object') return item;
  const clone: Record<string, any> = {};
  const blobFields = new Set([
    'aadhaarFile',
    'aadhaarFrontImage',
    'aadhaarBackImage',
    'paymentProof',
    'paymentProofImage',
    'paymentReceiptUrl',
  ]);
  for (const [key, val] of Object.entries(item)) {
    if (blobFields.has(key) && typeof val === 'string' && val.length > 1500) {
      continue;
    }
    clone[key] = val;
  }
  return clone;
}

function notifyCacheListeners(): void {
  cacheListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore subscriber errors
    }
  });
}

async function persistCache(): Promise<void> {
  try {
    const payload = {
      requests: cachedJoiningRequests.map(stripOversizedBlobs),
      visits: cachedScheduledVisits.map(stripOversizedBlobs),
    };
    await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Non-fatal persistence error
  }
}

export function subscribeTenantBookingCache(listener: () => void): () => void {
  cacheListeners.add(listener);
  return () => {
    cacheListeners.delete(listener);
  };
}

export function getCachedMyJoiningRequests(): any[] {
  return cachedJoiningRequests;
}

export function hasLoadedMyJoiningRequests(): boolean {
  return hasLoadedJoiningRequestsFlag;
}

export function setCachedMyJoiningRequests(list: any[]): void {
  cachedJoiningRequests = Array.isArray(list) ? list : [];
  hasLoadedJoiningRequestsFlag = true;
  persistCache();
  notifyCacheListeners();
}

export function upsertCachedJoiningRequest(item: any): void {
  if (!item || typeof item !== 'object') return;
  const itemId = item.id !== undefined && item.id !== null ? String(item.id) : '';
  const idx = itemId
    ? cachedJoiningRequests.findIndex((existing) => String(existing?.id || '') === itemId)
    : -1;

  if (idx >= 0) {
    const next = [...cachedJoiningRequests];
    next[idx] = { ...next[idx], ...item };
    cachedJoiningRequests = next;
  } else {
    cachedJoiningRequests = [item, ...cachedJoiningRequests];
  }
  persistCache();
  notifyCacheListeners();
}

export function patchCachedJoiningRequest(requestId: string, patch: Record<string, any>): void {
  const targetId = String(requestId || '').trim();
  if (!targetId) return;
  const idx = cachedJoiningRequests.findIndex((existing) => String(existing?.id || '') === targetId);
  if (idx < 0) return;

  const next = [...cachedJoiningRequests];
  next[idx] = { ...next[idx], ...patch };
  cachedJoiningRequests = next;
  persistCache();
  notifyCacheListeners();
}

export function getCachedMyScheduledVisits(): any[] {
  return cachedScheduledVisits;
}

export function hasLoadedMyScheduledVisits(): boolean {
  return hasLoadedScheduledVisitsFlag;
}

export function setCachedMyScheduledVisits(list: any[]): void {
  cachedScheduledVisits = Array.isArray(list) ? list : [];
  hasLoadedScheduledVisitsFlag = true;
  persistCache();
  notifyCacheListeners();
}

export function upsertCachedScheduledVisit(item: any): void {
  if (!item || typeof item !== 'object') return;
  const itemId = item.id !== undefined && item.id !== null ? String(item.id) : '';
  const idx = itemId
    ? cachedScheduledVisits.findIndex((existing) => String(existing?.id || '') === itemId)
    : -1;

  if (idx >= 0) {
    const next = [...cachedScheduledVisits];
    next[idx] = { ...next[idx], ...item };
    cachedScheduledVisits = next;
  } else {
    cachedScheduledVisits = [item, ...cachedScheduledVisits];
  }
  persistCache();
  notifyCacheListeners();
}

export function patchCachedScheduledVisit(visitId: string, patch: Record<string, any>): void {
  const targetId = String(visitId || '').trim();
  if (!targetId) return;
  const idx = cachedScheduledVisits.findIndex((existing) => String(existing?.id || '') === targetId);
  if (idx < 0) return;

  const next = [...cachedScheduledVisits];
  next[idx] = { ...next[idx], ...patch };
  cachedScheduledVisits = next;
  persistCache();
  notifyCacheListeners();
}

export async function hydrateTenantBookingCache(): Promise<void> {
  if (hasLoadedJoiningRequestsFlag && hasLoadedScheduledVisitsFlag) return;
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    try {
      const [token, activeRole] = await Promise.all([
        tokenStorage.getAccessToken('TENANT'),
        tokenStorage.getActiveRole(),
      ]);
      if (!token || (activeRole && activeRole !== 'TENANT')) {
        return;
      }

      const raw = await AsyncStorage.getItem(CACHE_STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw);
      let updated = false;
      if (!hasLoadedJoiningRequestsFlag && Array.isArray(parsed?.requests)) {
        cachedJoiningRequests = parsed.requests;
        hasLoadedJoiningRequestsFlag = true;
        updated = true;
      }
      if (!hasLoadedScheduledVisitsFlag && Array.isArray(parsed?.visits)) {
        cachedScheduledVisits = parsed.visits;
        hasLoadedScheduledVisitsFlag = true;
        updated = true;
      }
      if (updated) {
        notifyCacheListeners();
      }
    } catch {
      // Ignore corrupt cache safely
    } finally {
      hydrationPromise = null;
    }
  })();

  return hydrationPromise;
}

export function clearTenantBookingCache(): void {
  cachedJoiningRequests = [];
  hasLoadedJoiningRequestsFlag = false;
  cachedScheduledVisits = [];
  hasLoadedScheduledVisitsFlag = false;
  hydrationPromise = null;
  AsyncStorage.removeItem(CACHE_STORAGE_KEY).catch(() => {});
  notifyCacheListeners();
}

onTenantSessionReset(() => {
  clearTenantBookingCache();
});

onAuthExpired((expiredRole) => {
  if (!expiredRole || expiredRole === 'TENANT') {
    clearTenantBookingCache();
  }
});
