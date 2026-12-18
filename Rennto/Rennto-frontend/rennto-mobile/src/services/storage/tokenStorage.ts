/**
 * Secure Token Storage Service using expo-secure-store.
 * Stores JWT Access and Refresh tokens encrypted on-device.
 * Guarantees tokens are NEVER persisted in plain AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SECURE_STORE_KEYS,
  LEGACY_ASYNC_STORAGE_TOKEN_KEYS,
  setStoreItem,
  getStoreItem,
  deleteStoreItem,
  clearWebMemoryStore,
  setActiveRole,
  getActiveRole,
  getAccessToken,
  getRefreshToken,
  purgeLegacyTokensFromAsyncStorage,
  notifyAuthExpired,
  onAuthExpired,
  onTenantSessionReset,
  notifyTenantSessionReset,
  onOwnerSessionReset,
  notifyOwnerSessionReset,
} from './tokenStorageCore';
import type { AuthRole } from './tokenStorageCore';

export {
  SECURE_STORE_KEYS,
  LEGACY_ASYNC_STORAGE_TOKEN_KEYS,
  setActiveRole,
  getActiveRole,
  getAccessToken,
  getRefreshToken,
  purgeLegacyTokensFromAsyncStorage,
  notifyAuthExpired,
  onAuthExpired,
  onTenantSessionReset,
  onOwnerSessionReset,
};
export type { AuthRole };

const normalizePhoneDigits = (phone?: string | null): string =>
  String(phone || '').replace(/\D/g, '').slice(-10);

const getOwnerTokenKeysForPhone = (phone?: string | null) => {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return null;
  return {
    access: `rennto_owner_access_${digits}`,
    refresh: `rennto_owner_refresh_${digits}`,
  };
};

/**
 * Snapshot the currently active OWNER tokens under a specific phone number
 * so multi-account switching can restore this account's JWT later.
 */
export async function snapshotOwnerTokensForPhone(phone?: string | null): Promise<void> {
  try {
    const keys = getOwnerTokenKeysForPhone(phone);
    if (!keys) return;
    const access = await getAccessToken('OWNER');
    const refresh = await getRefreshToken('OWNER');
    if (access) await setStoreItem(keys.access, access);
    if (refresh) await setStoreItem(keys.refresh, refresh);
  } catch (error) {
    console.warn('[tokenStorage] Error snapshotting owner tokens:', error);
  }
}

/**
 * Persist refreshed tokens for a specific owner phone without overwriting
 * the currently active owner session when validating a background account.
 */
export async function saveOwnerTokensForPhone(
  phone: string | null | undefined,
  accessToken: string,
  refreshToken?: string | null
): Promise<void> {
  try {
    const digits = normalizePhoneDigits(phone);
    const keys = getOwnerTokenKeysForPhone(digits);
    if (keys) {
      await setStoreItem(keys.access, accessToken);
      if (refreshToken) await setStoreItem(keys.refresh, refreshToken);
    }

    const activeRole = await getActiveRole();
    const activeOwnerPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
    if (activeRole === 'OWNER' && (!activeOwnerPhone || activeOwnerPhone === digits)) {
      await setStoreItem(SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN, accessToken);
      await setStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN, accessToken);
      if (refreshToken) {
        await setStoreItem(SECURE_STORE_KEYS.OWNER_REFRESH_TOKEN, refreshToken);
        await setStoreItem(SECURE_STORE_KEYS.REFRESH_TOKEN, refreshToken);
      }
    }
  } catch (error) {
    console.warn('[tokenStorage] Error saving per-phone owner tokens:', error);
  }
}

/**
 * Activate stored JWT tokens for a switched owner phone number.
 */
export async function activateOwnerTokensForPhone(phone?: string | null): Promise<boolean> {
  try {
    const keys = getOwnerTokenKeysForPhone(phone);
    if (!keys) return false;
    const access = await getStoreItem(keys.access);
    const refresh = await getStoreItem(keys.refresh);
    if (!access && !refresh) return false;
    if (access) {
      await setStoreItem(SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN, access);
      await setStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN, access);
    } else {
      await deleteStoreItem(SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN);
    }
    if (refresh) {
      await setStoreItem(SECURE_STORE_KEYS.OWNER_REFRESH_TOKEN, refresh);
      await setStoreItem(SECURE_STORE_KEYS.REFRESH_TOKEN, refresh);
    }
    await setActiveRole('OWNER');
    return true;
  } catch (error) {
    console.warn('[tokenStorage] Error activating owner tokens:', error);
    return false;
  }
}

/**
 * Read stored JWT tokens for a specific owner phone number without mutating active tokens.
 */
export async function getOwnerTokensForPhone(
  phone?: string | null
): Promise<{ access: string | null; refresh: string | null }> {
  try {
    const digits = normalizePhoneDigits(phone);
    const keys = getOwnerTokenKeysForPhone(digits);
    let access = keys ? await getStoreItem(keys.access) : null;
    let refresh = keys ? await getStoreItem(keys.refresh) : null;
    if ((!access || !refresh) && digits) {
      const activeOwnerPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
      if (activeOwnerPhone && activeOwnerPhone === digits) {
        if (!access) access = await getAccessToken('OWNER');
        if (!refresh) refresh = await getRefreshToken('OWNER');
      }
    }
    return { access, refresh };
  } catch (error) {
    console.warn('[tokenStorage] Error reading per-phone owner tokens:', error);
    return { access: null, refresh: null };
  }
}

/**
 * Clear per-phone owner tokens on full logout or account deletion.
 */
export async function clearOwnerTokensForPhones(phones: (string | undefined | null)[]): Promise<void> {
  try {
    const seen = new Set<string>();
    for (const p of phones) {
      const keys = getOwnerTokenKeysForPhone(p);
      if (!keys || seen.has(keys.access)) continue;
      seen.add(keys.access);
      await deleteStoreItem(keys.access);
      await deleteStoreItem(keys.refresh);
    }
  } catch (error) {
    console.warn('[tokenStorage] Error clearing per-phone owner tokens:', error);
  }
}

/**
 * Clear active owner tokens along with the active owner phone snapshot.
 */
export async function clearActiveOwnerSessionTokens(): Promise<void> {
  try {
    const activeOwnerPhone = await AsyncStorage.getItem('ownerPhone');
    if (activeOwnerPhone) {
      await clearOwnerTokensForPhones([activeOwnerPhone]);
    }
    await clearTokens('OWNER');
  } catch (error) {
    console.warn('[tokenStorage] Error clearing active owner session tokens:', error);
  }
}

/**
 * Clear invalid/expired tokens (including active owner phone snapshot) and notify listeners.
 */
export async function handleUnauthorizedExpiration(role?: AuthRole): Promise<void> {
  let targetRole: 'OWNER' | 'TENANT' | null = null;
  try {
    const rawRole = role ? role.toUpperCase() : await getActiveRole();
    targetRole = rawRole === 'OWNER' || rawRole === 'TENANT' ? rawRole : null;
    if (targetRole === 'OWNER') {
      await clearActiveOwnerSessionTokens();
    } else if (targetRole === 'TENANT') {
      await clearTokens('TENANT');
      await AsyncStorage.multiRemove([
        '@rennto:current_tenant_session',
        '@rennto:current_auth_session',
      ]).catch(() => {});
    } else {
      await clearTokens();
    }
  } catch (error) {
    console.warn('[tokenStorage] Error handling unauthorized expiration:', error);
  }
  notifyAuthExpired(targetRole);
}

/**
 * Persist access and optional refresh tokens in encrypted storage with role scoping.
 */
export async function setTokens(
  accessToken: string,
  refreshToken?: string | null,
  role?: AuthRole,
  ownerPhone?: string | null
): Promise<void> {
  try {
    const resolvedRole = role ? role.toUpperCase() : await getActiveRole();
    await setStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN, accessToken);
    if (refreshToken) {
      await setStoreItem(SECURE_STORE_KEYS.REFRESH_TOKEN, refreshToken);
    }

    if (resolvedRole === 'OWNER') {
      await setStoreItem(SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN, accessToken);
      if (refreshToken) await setStoreItem(SECURE_STORE_KEYS.OWNER_REFRESH_TOKEN, refreshToken);
      let targetOwnerPhone = ownerPhone;
      if (!targetOwnerPhone) {
        targetOwnerPhone = await AsyncStorage.getItem('ownerPhone');
      }
      const phoneKeys = getOwnerTokenKeysForPhone(targetOwnerPhone);
      if (phoneKeys) {
        await setStoreItem(phoneKeys.access, accessToken);
        if (refreshToken) await setStoreItem(phoneKeys.refresh, refreshToken);
      }
      await setActiveRole('OWNER');
    } else if (resolvedRole === 'TENANT') {
      await setStoreItem(SECURE_STORE_KEYS.TENANT_ACCESS_TOKEN, accessToken);
      if (refreshToken) await setStoreItem(SECURE_STORE_KEYS.TENANT_REFRESH_TOKEN, refreshToken);
      await setActiveRole('TENANT');
    }

    // Ensure tokens are removed from AsyncStorage so only mobile number is kept there
    await purgeLegacyTokensFromAsyncStorage();
  } catch (error) {
    console.warn('[tokenStorage] Error saving tokens securely:', error);
  }
}

/**
 * Clear tokens from SecureStore on logout or 401 refresh failure.
 */
export async function clearTokens(role?: AuthRole): Promise<void> {
  try {
    const normRole = role ? role.toUpperCase() : null;
    if (normRole === 'OWNER') {
      await deleteStoreItem(SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.OWNER_REFRESH_TOKEN);
      notifyOwnerSessionReset();
      const active = await getActiveRole();
      if (active === 'OWNER') {
        await deleteStoreItem(SECURE_STORE_KEYS.ACTIVE_ROLE);
        await deleteStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN);
        await deleteStoreItem(SECURE_STORE_KEYS.REFRESH_TOKEN);
      }
    } else if (normRole === 'TENANT') {
      await deleteStoreItem(SECURE_STORE_KEYS.TENANT_ACCESS_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.TENANT_REFRESH_TOKEN);
      notifyTenantSessionReset();
      const active = await getActiveRole();
      if (active === 'TENANT') {
        await deleteStoreItem(SECURE_STORE_KEYS.ACTIVE_ROLE);
        await deleteStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN);
        await deleteStoreItem(SECURE_STORE_KEYS.REFRESH_TOKEN);
      }
    } else {
      await deleteStoreItem(SECURE_STORE_KEYS.ACCESS_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.REFRESH_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.OWNER_ACCESS_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.OWNER_REFRESH_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.TENANT_ACCESS_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.TENANT_REFRESH_TOKEN);
      await deleteStoreItem(SECURE_STORE_KEYS.ACTIVE_ROLE);
      clearWebMemoryStore();
      notifyOwnerSessionReset();
      notifyTenantSessionReset();
    }

    // Also purge any accidental token remnants from AsyncStorage
    await purgeLegacyTokensFromAsyncStorage();
  } catch (error) {
    console.warn('[tokenStorage] Error clearing tokens:', error);
  }
}

export const tokenStorage = {
  setTokens,
  saveOwnerTokensForPhone,
  snapshotOwnerTokensForPhone,
  activateOwnerTokensForPhone,
  getOwnerTokensForPhone,
  clearOwnerTokensForPhones,
  clearActiveOwnerSessionTokens,
  handleUnauthorizedExpiration,
  getAccessToken,
  getRefreshToken,
  clearTokens,
  setActiveRole,
  getActiveRole,
  purgeLegacyTokensFromAsyncStorage,
  notifyAuthExpired,
  onAuthExpired,
};

export default tokenStorage;
