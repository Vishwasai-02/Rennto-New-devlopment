import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  isSqliteFullError,
  sanitizeSlug,
  offloadDataUriToCache,
  sanitizeFloorsForStorage,
  compactPropertyCachePayload,
  compactOwnerAccountsForStorage,
} from './asyncStorageCompaction';

export {
  isSqliteFullError,
  offloadDataUriToCache,
  sanitizeFloorsForStorage,
  compactPropertyCachePayload,
  compactOwnerAccountsForStorage,
};

const LARGE_CACHE_CHARS = 40000;
const HEAVY_FLOORS_CHARS = 100000;

let activeCleanupPromise: Promise<void> | null = null;

const isPropertyCacheKey = (key: string): boolean =>
  key === '@registered_property_data' || key.startsWith('@registered_property_data_');

const isFloorsCacheKey = (key: string): boolean =>
  key === '@local_floors_data' || key.startsWith('@local_floors_data_');

const isImageCacheKey = (key: string): boolean =>
  key === '@owner_profile_image' ||
  key === 'ownerProfileImage' ||
  key === '@tenant_profile_image' ||
  key === '@owner_property_images' ||
  key.startsWith('@owner_property_images_');

const replaceItemSafely = async (key: string, value: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, value);
  } catch (err) {
    if (!isSqliteFullError(err)) throw err;
    await AsyncStorage.removeItem(key).catch(() => {});
    await AsyncStorage.setItem(key, value);
  }
};

/**
 * Frees SQLite pages inside AsyncStorage when RKStorage hits Android's 6MB limit
 * by purging regenerable server caches and compacting account/floor records.
 */
export async function purgeBloatedCaches(): Promise<void> {
  if (activeCleanupPromise) {
    return activeCleanupPromise;
  }

  activeCleanupPromise = (async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const keysToRemove = keys.filter(
        (k) =>
          isPropertyCacheKey(k) ||
          isImageCacheKey(k) ||
          k === '@tenant_profile_data' ||
          k === '@local_floors_data'
      );

      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }

      // Shrink loggedInOwnerAccounts if it contains inline base64 images
      const rawAccounts = await AsyncStorage.getItem('loggedInOwnerAccounts');
      if (rawAccounts && (rawAccounts.includes('data:image/') || rawAccounts.length > 20000)) {
        try {
          const parsed = JSON.parse(rawAccounts);
          if (Array.isArray(parsed)) {
            const compacted = await compactOwnerAccountsForStorage(parsed);
            await replaceItemSafely('loggedInOwnerAccounts', JSON.stringify(compacted));
          }
        } catch {
          await AsyncStorage.removeItem('loggedInOwnerAccounts');
        }
      }

      // Shrink scoped floor keys if they contain inline base64 images
      const scopedFloorKeys = keys.filter((k) => k.startsWith('@local_floors_data_'));
      for (const fKey of scopedFloorKeys) {
        try {
          const rawFloor = await AsyncStorage.getItem(fKey);
          if (rawFloor && (rawFloor.includes('data:') || rawFloor.length > HEAVY_FLOORS_CHARS)) {
            const parsed = JSON.parse(rawFloor);
            if (Array.isArray(parsed)) {
              const sanitized = await sanitizeFloorsForStorage(parsed, fKey);
              await replaceItemSafely(fKey, JSON.stringify(sanitized));
            }
          }
        } catch {
          await AsyncStorage.removeItem(fKey).catch(() => {});
        }
      }
    } catch (cleanupErr) {
      console.warn('[asyncStorageSafe] purgeBloatedCaches error:', cleanupErr);
    } finally {
      activeCleanupPromise = null;
    }
  })();

  return activeCleanupPromise;
}

/**
 * Startup compaction: shrinks any legacy bloated keys already stored in SQLite
 * so existing installs recover before hitting SQLITE_FULL.
 */
export async function compactExistingAsyncStorage(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    for (const key of keys) {
      try {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) continue;

        if (isPropertyCacheKey(key)) {
          if (
            raw.length > LARGE_CACHE_CHARS ||
            raw.includes('data:image/') ||
            raw.includes('"galleryImages"') ||
            raw.includes('"gallery_images"') ||
            raw.includes('"step2"')
          ) {
            const parsed = JSON.parse(raw);
            const compacted = await compactPropertyCachePayload(parsed, key.replace('@registered_property_data_', ''));
            await replaceItemSafely(key, JSON.stringify(compacted));
          }
          continue;
        }

        if (key === 'loggedInOwnerAccounts') {
          if (raw.includes('data:image/') || raw.length > 20000) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const compacted = await compactOwnerAccountsForStorage(parsed);
              await replaceItemSafely(key, JSON.stringify(compacted));
            }
          }
          continue;
        }

        if (isFloorsCacheKey(key)) {
          if (raw.includes('data:') || raw.length > HEAVY_FLOORS_CHARS) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const compacted = await sanitizeFloorsForStorage(parsed, key);
              await replaceItemSafely(key, JSON.stringify(compacted));
            }
          }
          continue;
        }

        if (isImageCacheKey(key) && raw.includes('data:image/')) {
          if (key.startsWith('@owner_property_images')) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const next = (
                await Promise.all(parsed.map((u, idx) => offloadDataUriToCache(u, `prop_gallery_${idx}`)))
              ).filter(Boolean);
              await replaceItemSafely(key, JSON.stringify(next));
            }
          } else {
            const fileUri = await offloadDataUriToCache(raw, sanitizeSlug(key));
            if (fileUri) {
              await replaceItemSafely(key, fileUri);
            } else {
              await AsyncStorage.removeItem(key);
            }
          }
          continue;
        }

        if (key === '@tenant_profile_data' && raw.includes('data:image/')) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && typeof parsed.profileImage === 'string') {
            parsed.profileImage = await offloadDataUriToCache(parsed.profileImage, 'tenant_profile');
            await replaceItemSafely(key, JSON.stringify(parsed));
          }
        }
      } catch (itemErr) {
        if (isSqliteFullError(itemErr)) {
          await purgeBloatedCaches();
          break;
        }
      }
    }
  } catch (err) {
    console.warn('[asyncStorageSafe] compactExistingAsyncStorage error:', err);
  }
}

/**
 * Safely writes to AsyncStorage, automatically reclaiming space on SQLITE_FULL
 * instead of failing login/session operations.
 */
export async function safeSetItem(
  key: string,
  value: string,
  options?: { optional?: boolean }
): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, value);
    return true;
  } catch (err) {
    if (isSqliteFullError(err)) {
      await purgeBloatedCaches();
      try {
        await AsyncStorage.setItem(key, value);
        return true;
      } catch (retryErr) {
        console.warn(`[asyncStorageSafe] Retry failed for key "${key}":`, retryErr);
        if (options?.optional) return false;
        throw retryErr;
      }
    }
    if (options?.optional) {
      console.warn(`[asyncStorageSafe] Optional write failed for key "${key}":`, err);
      return false;
    }
    throw err;
  }
}
