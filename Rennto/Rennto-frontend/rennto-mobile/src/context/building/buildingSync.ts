import AsyncStorage from '@react-native-async-storage/async-storage';
import BASE_URL, { fetchWithAuth } from '../../config/Api';
import { tokenStorage } from '../../services/storage/tokenStorage';
import { Floor, PropertyDetails } from '../../app/owner-mobile/screens/dashboard/domain/building.types';
import { LOCAL_FLOORS_KEY, BLOCKED_TENANTS_KEY, getLocalFloorsKey, convertFloors } from './buildingUtils';
import {
  compactPropertyCachePayload,
  safeSetItem,
  sanitizeFloorsForStorage,
} from '../../services/storage/asyncStorageSafe';
import {
  mergeFloorsPreservingTenants,
  resolveAuthenticatedOwnerPhone,
  mapCachedRegistrationToBuilding,
  fetchAndSyncRemoteBuildingData,
} from './buildingPayloadSync';

export { mergeFloorsPreservingTenants };

export async function saveLocalFloorsPersistence(updatedFloors: Floor[]) {
  try {
    let phone = await AsyncStorage.getItem('ownerPhone');
    if (!phone || !phone.trim()) {
      phone = await AsyncStorage.getItem('userPhone');
    }
    const cleanPhone = phone ? phone.trim().replace(/\D/g, '').slice(-10) : '';
    const selectedAccId = await AsyncStorage.getItem('selectedAccountId');
    const accIdStr = String(selectedAccId || '').trim();
    const isUuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accIdStr);
    const isCustomPropScope = Boolean(
      accIdStr &&
      ((accIdStr.startsWith('PRP-') && cleanPhone && accIdStr !== `PRP-${cleanPhone}`) || isUuidId)
    );

    const safeFloors = await sanitizeFloorsForStorage(updatedFloors, (isCustomPropScope ? selectedAccId : cleanPhone) || 'floors');
    const safeFloorsJson = JSON.stringify(safeFloors);

    if (isCustomPropScope && selectedAccId) {
      await safeSetItem(`@local_floors_data_${selectedAccId}`, safeFloorsJson, { optional: true });
      const propScopedRaw = await AsyncStorage.getItem(`@registered_property_data_${selectedAccId}`);
      if (propScopedRaw) {
        try {
          const cached = await compactPropertyCachePayload(JSON.parse(propScopedRaw), selectedAccId);
          cached.floors = safeFloors;
          await safeSetItem(`@registered_property_data_${selectedAccId}`, JSON.stringify(cached), { optional: true });
        } catch {}
      }
    } else if (cleanPhone) {
      const key = getLocalFloorsKey(cleanPhone);
      await safeSetItem(key, safeFloorsJson, { optional: true });

      // Also sync to scoped cached registration data for this owner
      const scopedCachedRaw = await AsyncStorage.getItem(`@registered_property_data_${cleanPhone}`);
      if (scopedCachedRaw) {
        try {
          const cached = await compactPropertyCachePayload(JSON.parse(scopedCachedRaw), cleanPhone);
          cached.floors = safeFloors;
          await safeSetItem(`@registered_property_data_${cleanPhone}`, JSON.stringify(cached), { optional: true });
        } catch {}
      }
    }

    await safeSetItem(LOCAL_FLOORS_KEY, safeFloorsJson, { optional: true });

    // Sync updated floors and room tenant occupancy to @registered_property_data
    const cachedRaw = await AsyncStorage.getItem('@registered_property_data');
    if (cachedRaw) {
      try {
        const cached = await compactPropertyCachePayload(JSON.parse(cachedRaw), cleanPhone || undefined);
        cached.floors = safeFloors;
        await safeSetItem('@registered_property_data', JSON.stringify(cached), { optional: true });
      } catch {}
    }

    // Sync updated floors (and manual resident allotments) directly to the backend database
    if (cleanPhone) {
      try {
        const syncUrl = `${BASE_URL}/api/owner_profile_update/${encodeURIComponent(cleanPhone)}/`;
        fetchWithAuth(syncUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...(isCustomPropScope && accIdStr
              ? accIdStr.startsWith('PRP-')
                ? { property_code: accIdStr }
                : { property_id: accIdStr }
              : {}),
            floors: updatedFloors,
            layout_data: updatedFloors,
          }),
        }).catch((err) => {
          console.log('Background sync of floors to server failed:', err);
        });
      } catch (syncErr) {
        console.warn('Error initiating background sync of floors:', syncErr);
      }
    }
  } catch (e) {
    console.warn('Failed to persist local floors:', e);
  }
}

export interface BuildingFetchResult {
  ownerScopeKey?: string;
  blockedTenants?: string[];
  localFloors?: Floor[];
  property?: PropertyDetails;
  serverFloors?: Floor[];
  authInvalid?: boolean;
}

export async function loadBuildingData(
  options?: { onCachedData?: (cached: BuildingFetchResult) => void }
): Promise<BuildingFetchResult> {
  const result: BuildingFetchResult = {};

  // 1. Batch independent storage and auth reads in parallel for fast dashboard render
  const [
    rawBlocked,
    rawDeleted,
    resolvedOwner,
    selectedAccId,
    token,
    activeRole,
  ] = await Promise.all([
    AsyncStorage.getItem(BLOCKED_TENANTS_KEY).catch(() => null),
    AsyncStorage.getItem('@deleted_tenant_ids').catch(() => null),
    resolveAuthenticatedOwnerPhone(),
    AsyncStorage.getItem('selectedAccountId').catch(() => null),
    tokenStorage.getAccessToken().catch(() => null),
    tokenStorage.getActiveRole().catch(() => null),
  ]);

  if (rawBlocked) {
    try {
      const parsed = JSON.parse(rawBlocked);
      if (Array.isArray(parsed)) {
        result.blockedTenants = parsed;
      }
    } catch (e) {
      console.warn('Error reading blocked tenants list:', e);
    }
  }

  let deletedTenantIds: string[] = [];
  if (rawDeleted) {
    try {
      const parsed = JSON.parse(rawDeleted);
      if (Array.isArray(parsed)) deletedTenantIds = parsed;
    } catch (e) {
      console.warn('Error reading deleted tenants list:', e);
    }
  }

  const { phone, cleanPhone } = resolvedOwner;
  if (!cleanPhone) {
    // If no owner is authenticated, do not load any other owner's data
    return { ...result, authInvalid: true };
  }

  const accIdStr = String(selectedAccId || '').trim();
  const isUuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accIdStr);
  const isCustomPropScope = Boolean(
    accIdStr &&
    ((accIdStr.startsWith('PRP-') && accIdStr !== `PRP-${cleanPhone}`) || isUuidId)
  );
  result.ownerScopeKey = `${cleanPhone}_${accIdStr}`;

  // Guard: Verify that an active, authenticated OWNER session exists before querying backend
  if (!token || activeRole !== 'OWNER') {
    // User is on RoleSelection, unauthenticated, or a tenant -> do not call owner API
    return { blockedTenants: result.blockedTenants, authInvalid: true };
  }

  // 2. Read property-scoped local floors and cached registration data in parallel
  const localKey = isCustomPropScope && selectedAccId
    ? `@local_floors_data_${selectedAccId}`
    : getLocalFloorsKey(cleanPhone);
  const regCacheKey = isCustomPropScope && selectedAccId
    ? `@registered_property_data_${selectedAccId}`
    : `@registered_property_data_${cleanPhone}`;

  const [localFloorsRaw, primaryCachedRaw] = await Promise.all([
    AsyncStorage.getItem(localKey).catch(() => null),
    AsyncStorage.getItem(regCacheKey).catch(() => null),
  ]);

  if (localFloorsRaw) {
    try {
      const localFloors = JSON.parse(localFloorsRaw);
      if (Array.isArray(localFloors) && localFloors.length > 0) {
        const converted = convertFloors(localFloors);
        result.localFloors = converted.map((f) => ({
          ...f,
          rooms: f.rooms.map((r) => ({
            ...r,
            tenants: (r.tenants || []).filter((t) => {
              if (deletedTenantIds.includes(t.id)) return false;
              const cleanP = t.phone ? t.phone.replace(/\D/g, '').slice(-10) : '';
              if (cleanP && deletedTenantIds.includes(`phone-${cleanP}`)) return false;
              return true;
            }),
          })),
        }));
      }
    } catch (e) {
      console.warn('Error reading local floors:', e);
    }
  }

  // 3. Immediately inspect cached registration data scoped strictly to current owner / property
  let cachedRaw = primaryCachedRaw;
  if (!cachedRaw && !isCustomPropScope) {
    cachedRaw = await AsyncStorage.getItem('@registered_property_data').catch(() => null);
  }
  if (cachedRaw) {
    const mapped = mapCachedRegistrationToBuilding(
      cachedRaw,
      cleanPhone,
      result.localFloors,
      deletedTenantIds
    );
    if (mapped.property) result.property = mapped.property;
    if (mapped.serverFloors) result.serverFloors = mapped.serverFloors;
  }

  // Emit property-scoped cached data immediately so UI renders without waiting on network
  if (options?.onCachedData && (result.property || result.localFloors || result.serverFloors)) {
    options.onCachedData({ ...result });
  }

  // 4. Query backend owner_data API (scoped strictly to current owner)
  const remoteResult = await fetchAndSyncRemoteBuildingData({
    cleanPhone,
    phone,
    selectedAccId,
    isCustomPropScope,
    localFloors: result.localFloors,
    deletedTenantIds,
  });

  if (remoteResult.authInvalid) {
    return { blockedTenants: result.blockedTenants, authInvalid: true };
  }
  if (remoteResult.property) result.property = remoteResult.property;
  if (remoteResult.serverFloors) result.serverFloors = remoteResult.serverFloors;
  if (remoteResult.localFloors) result.localFloors = remoteResult.localFloors;

  return result;
}
