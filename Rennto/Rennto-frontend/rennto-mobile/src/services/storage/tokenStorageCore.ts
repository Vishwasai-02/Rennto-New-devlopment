/**
 * Core encrypted storage primitives, role/token getters, and session lifecycle listeners.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const SECURE_STORE_KEYS = {
  ACCESS_TOKEN: 'rennto_access_token',
  REFRESH_TOKEN: 'rennto_refresh_token',
  OWNER_ACCESS_TOKEN: 'rennto_owner_access_token',
  OWNER_REFRESH_TOKEN: 'rennto_owner_refresh_token',
  TENANT_ACCESS_TOKEN: 'rennto_tenant_access_token',
  TENANT_REFRESH_TOKEN: 'rennto_tenant_refresh_token',
  ACTIVE_ROLE: 'rennto_active_role',
} as const;

export type AuthRole = 'OWNER' | 'TENANT' | 'owner' | 'tenant';

// Legacy AsyncStorage token keys that must be purged
export const LEGACY_ASYNC_STORAGE_TOKEN_KEYS = [
  'token',
  'userToken',
  'accessToken',
  'refreshToken',
  '@token',
  '@owner_token',
  '@tenant_token',
  '@owner_user',
  '@tenant_user',
  '@user',
];

type AuthExpiredListener = (expiredRole?: 'OWNER' | 'TENANT' | null) => void;
const authExpiredListeners = new Set<AuthExpiredListener>();
type TenantSessionResetListener = () => void;
const tenantSessionResetListeners = new Set<TenantSessionResetListener>();
type OwnerSessionResetListener = () => void;
const ownerSessionResetListeners = new Set<OwnerSessionResetListener>();

// In-memory write-through cache so API interceptors never block on SecureStore native IPC twice per request
const memoryStoreCache = new Map<string, string | null>();
// In-memory fallback for web environments where SecureStore native APIs are not present
const webMemoryStore = new Map<string, string>();
let secureStoreAvailablePromise: Promise<boolean> | null = null;

async function isSecureStoreAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!secureStoreAvailablePromise) {
    secureStoreAvailablePromise = SecureStore.isAvailableAsync().catch(() => false);
  }
  return secureStoreAvailablePromise;
}

export async function setStoreItem(key: string, value: string): Promise<void> {
  memoryStoreCache.set(key, value);
  try {
    const available = await isSecureStoreAvailable();
    if (available) {
      await SecureStore.setItemAsync(key, value);
    } else if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    } else {
      webMemoryStore.set(key, value);
    }
  } catch (error) {
    console.warn(`[tokenStorage] Failed to set "${key}":`, error);
  }
}

export async function getStoreItem(key: string): Promise<string | null> {
  if (memoryStoreCache.has(key)) {
    return memoryStoreCache.get(key) ?? null;
  }
  try {
    const available = await isSecureStoreAvailable();
    let val: string | null = null;
    if (available) {
      val = await SecureStore.getItemAsync(key);
    } else if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      val = window.localStorage.getItem(key);
    } else {
      val = webMemoryStore.get(key) || null;
    }
    memoryStoreCache.set(key, val);
    return val;
  } catch (error) {
    console.warn(`[tokenStorage] Failed to read "${key}":`, error);
    return null;
  }
}

export async function deleteStoreItem(key: string): Promise<void> {
  memoryStoreCache.delete(key);
  try {
    const available = await isSecureStoreAvailable();
    if (available) {
      await SecureStore.deleteItemAsync(key);
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
    webMemoryStore.delete(key);
  } catch (error) {
    console.warn(`[tokenStorage] Failed to delete "${key}":`, error);
  }
}

export function clearWebMemoryStore(): void {
  memoryStoreCache.clear();
  webMemoryStore.clear();
}

export async function setActiveRole(role: AuthRole | null): Promise<void> {
  const norm = role ? role.toUpperCase() : '';
  if (norm === 'OWNER' || norm === 'TENANT') {
    await setStoreItem(SECURE_STORE_KEYS.ACTIVE_ROLE, norm);
  } else {
    await deleteStoreItem(SECURE_STORE_KEYS.ACTIVE_ROLE);
  }
}

export async function getActiveRole(): Promise<'OWNER' | 'TENANT' | null> {
  const val = await getStoreItem(SECURE_STORE_KEYS.ACTIVE_ROLE);
  if (val === 'OWNER' || val === 'TENANT') return val;
  return null;
}

async function getScopedToken(kind: 'access' | 'refresh', role?: AuthRole): Promise<string | null> {
  try {
    const activeRole = await getActiveRole();
    const normRole = role ? role.toUpperCase() : activeRole;
    const ownerKey =
      kind === 'access' ? SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN : SECURE_STORE_KEYS.OWNER_REFRESH_TOKEN;
    const tenantKey =
      kind === 'access' ? SECURE_STORE_KEYS.TENANT_ACCESS_TOKEN : SECURE_STORE_KEYS.TENANT_REFRESH_TOKEN;
    const genericKey =
      kind === 'access' ? SECURE_STORE_KEYS.ACCESS_TOKEN : SECURE_STORE_KEYS.REFRESH_TOKEN;

    if (normRole === 'OWNER') {
      const ownerToken = await getStoreItem(ownerKey);
      if (ownerToken) return ownerToken;
      // Never leak a tenant's generic token when explicitly requesting OWNER
      if (!role || activeRole === 'OWNER') {
        return await getStoreItem(genericKey);
      }
      return null;
    }

    if (normRole === 'TENANT') {
      const tenantToken = await getStoreItem(tenantKey);
      if (tenantToken) return tenantToken;
      // Never leak an owner's generic token when explicitly requesting TENANT
      if (!role || activeRole === 'TENANT') {
        return await getStoreItem(genericKey);
      }
      return null;
    }

    return await getStoreItem(genericKey);
  } catch (error) {
    console.warn(`[tokenStorage] Error getting ${kind} token:`, error);
    return null;
  }
}

/**
 * Retrieve decrypted JWT Access Token.
 */
export async function getAccessToken(role?: AuthRole): Promise<string | null> {
  return getScopedToken('access', role);
}

/**
 * Retrieve decrypted JWT Refresh Token.
 */
export async function getRefreshToken(role?: AuthRole): Promise<string | null> {
  return getScopedToken('refresh', role);
}

/**
 * Purge legacy token keys from AsyncStorage.
 * Keeps user mobile number (ownerPhone, tenantPhone, userPhone) intact.
 */
export async function purgeLegacyTokensFromAsyncStorage(): Promise<void> {
  try {
    await AsyncStorage.multiRemove(LEGACY_ASYNC_STORAGE_TOKEN_KEYS);

    // Sanitize session object if present in AsyncStorage so no raw token exists there
    const sessionRaw = await AsyncStorage.getItem('@rennto:current_auth_session');
    if (sessionRaw) {
      try {
        const session = JSON.parse(sessionRaw);
        if (session.token || session.accessToken || session.refreshToken) {
          delete session.token;
          delete session.accessToken;
          delete session.refreshToken;
          await AsyncStorage.setItem('@rennto:current_auth_session', JSON.stringify(session));
        }
      } catch {
        // invalid JSON
      }
    }
  } catch {
    // Non-fatal cleanup warning
  }
}

/**
 * Notify subscribers (e.g. navigation / root auth listeners) that auth has expired.
 */
export function notifyAuthExpired(expiredRole?: 'OWNER' | 'TENANT' | null): void {
  authExpiredListeners.forEach((listener) => {
    try {
      listener(expiredRole);
    } catch (e) {
      console.warn('[tokenStorage] Error running auth expired listener:', e);
    }
  });
}

/**
 * Subscribe to auth expiration events (triggered when 401 refresh fails).
 */
export function onAuthExpired(listener: AuthExpiredListener): () => void {
  authExpiredListeners.add(listener);
  return () => {
    authExpiredListeners.delete(listener);
  };
}

/**
 * Subscribe to tenant session clear/reset events so tenant caches never leak across sessions.
 */
export function onTenantSessionReset(listener: TenantSessionResetListener): () => void {
  tenantSessionResetListeners.add(listener);
  return () => {
    tenantSessionResetListeners.delete(listener);
  };
}

export function notifyTenantSessionReset(): void {
  tenantSessionResetListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

/**
 * Subscribe to owner session clear/reset events so owner caches never leak across sessions.
 */
export function onOwnerSessionReset(listener: OwnerSessionResetListener): () => void {
  ownerSessionResetListeners.add(listener);
  return () => {
    ownerSessionResetListeners.delete(listener);
  };
}

export function notifyOwnerSessionReset(): void {
  ownerSessionResetListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}
