import AsyncStorage from '@react-native-async-storage/async-storage';
import BASE_URL, { fetchWithAuth } from '../../config/Api';
import { Floor, PropertyDetails, Tenant } from '../../app/owner-mobile/screens/dashboard/domain/building.types';
import { getLocalFloorsKey, parseStayType, convertFloors } from './buildingUtils';
import {
  compactPropertyCachePayload,
  safeSetItem,
  sanitizeFloorsForStorage,
} from '../../services/storage/asyncStorageSafe';

export function mergeFloorsPreservingTenants(
  serverFloors: Floor[],
  localFloors?: Floor[],
  deletedTenantIds: string[] = []
): Floor[] {
  if (!serverFloors || serverFloors.length === 0) return [];

  // Build a lookup map of all local tenants indexed by room identifier
  const localRoomTenantsMap = new Map<string, Tenant[]>();
  if (localFloors && localFloors.length > 0) {
    for (const lf of localFloors) {
      for (const lr of lf.rooms) {
        if (Array.isArray(lr.tenants) && lr.tenants.length > 0) {
          const key1 = `${String(lf.floorNo || lf.label)}_${String(lr.roomNo || lr.label)}`.toLowerCase();
          const key2 = String(lr.roomNo || lr.label).toLowerCase();
          localRoomTenantsMap.set(key1, lr.tenants);
          localRoomTenantsMap.set(key2, lr.tenants);
        }
      }
    }
  }

  // Map server floors with merged tenants
  const mergedServerFloors = serverFloors.map((sf) => {
    return {
      ...sf,
      rooms: sf.rooms.map((sr) => {
        const key1 = `${String(sf.floorNo || sf.label)}_${String(sr.roomNo || sr.label)}`.toLowerCase();
        const key2 = String(sr.roomNo || sr.label).toLowerCase();
        const localTenants = localRoomTenantsMap.get(key1) || localRoomTenantsMap.get(key2) || [];
        const serverTenants = Array.isArray(sr.tenants) ? sr.tenants : [];

        const combined = [...serverTenants];
        for (const lt of localTenants) {
          if (!lt) continue;
          if (deletedTenantIds.includes(lt.id)) continue;
          const cleanLtPhone = lt.phone ? lt.phone.replace(/\D/g, '').slice(-10) : '';
          if (cleanLtPhone && deletedTenantIds.includes(`phone-${cleanLtPhone}`)) continue;
          const alreadyIn = combined.some((st) => {
            const cleanStPhone = st.phone ? st.phone.replace(/\D/g, '').slice(-10) : '';
            return (
              (cleanLtPhone && cleanStPhone && cleanLtPhone === cleanStPhone) ||
              st.name.trim().toLowerCase() === lt.name.trim().toLowerCase()
            );
          });
          if (!alreadyIn) {
            combined.push(lt);
          }
        }

        const filteredCombined = combined.filter(Boolean);

        return {
          ...sr,
          beds: Math.max(sr.beds, filteredCombined.length),
          tenants: filteredCombined,
        };
      }),
    };
  });

  // Also include any new rooms that were added locally and do not exist on the server
  if (localFloors && localFloors.length > 0) {
    for (const lf of localFloors) {
      const targetSf = mergedServerFloors.find(
        (sf) =>
          sf.label.toLowerCase() === lf.label.toLowerCase() ||
          String(sf.floorNo) === String(lf.floorNo)
      );
      if (targetSf) {
        for (const lr of lf.rooms) {
          const exists = targetSf.rooms.some(
            (sr) =>
              String(sr.roomNo).toLowerCase() === String(lr.roomNo).toLowerCase() ||
              sr.label.toLowerCase() === lr.label.toLowerCase()
          );
          if (!exists) {
            targetSf.rooms.push(lr);
          }
        }
      }
    }
  }

  return mergedServerFloors;
}

export async function resolveAuthenticatedOwnerPhone(): Promise<{ phone: string | null; cleanPhone: string }> {
  let phone = await AsyncStorage.getItem('ownerPhone');
  if (!phone || !phone.trim()) {
    phone = await AsyncStorage.getItem('userPhone');
  }
  if (!phone || !phone.trim()) {
    const sessionRaw = await AsyncStorage.getItem('@rennto:current_auth_session');
    if (sessionRaw) {
      try {
        const s = JSON.parse(sessionRaw);
        phone = s.user?.phone || s.user?.mobile;
      } catch {}
    }
  }
  if (!phone || !phone.trim()) {
    const userRaw =
      (await AsyncStorage.getItem('@owner_user')) ||
      (await AsyncStorage.getItem('user'));
    if (userRaw) {
      try {
        const u = JSON.parse(userRaw);
        phone = u.mobile || u.phone || u.mobile_number;
      } catch {}
    }
  }

  const cleanPhone = phone ? phone.trim().replace(/\D/g, '').slice(-10) : '';
  return { phone, cleanPhone };
}

export function mapCachedRegistrationToBuilding(
  cachedRaw: string,
  cleanPhone: string,
  localFloors?: Floor[],
  deletedTenantIds: string[] = []
): { property?: PropertyDetails; serverFloors?: Floor[] } {
  try {
    const cached = JSON.parse(cachedRaw);
    const cachedPhone = (cached.ownerPhone || '').replace(/\D/g, '').slice(-10);
    if (!cachedPhone || cleanPhone !== cachedPhone) {
      return {};
    }

    const cachedOwner = cached.ownerName || '';
    const cachedProp =
      cached.propertyName && cached.propertyName !== cachedOwner
        ? cached.propertyName
        : cachedOwner
          ? `${cachedOwner}'s Stay`
          : 'My Stay';

    const property: PropertyDetails = {
      id: cached.propertyCode || cached.id || (cleanPhone ? `PRP-${cleanPhone}` : ''),
      name: cachedProp,
      ownerName: cachedOwner || 'Owner',
      ownerPhone: cached.ownerPhone || cleanPhone,
      address: cached.address || cached.location || '',
      stayType: parseStayType(cached.stayType),
      unreadCount: 0,
      basicRent: cached.basicRent || '0',
      securityDeposit: cached.securityDeposit || cached.deposit || cached.depositAmount || '0',
      acExtraCharge: cached.acExtraCharge || cached.acCharges || cached.acCost || '0',
    };

    let serverFloors: Floor[] | undefined;
    if (Array.isArray(cached.floors) && cached.floors.length > 0) {
      const converted = convertFloors(cached.floors);
      serverFloors = mergeFloorsPreservingTenants(converted, localFloors, deletedTenantIds);
    }

    return { property, serverFloors };
  } catch (e) {
    console.warn('Error reading cached registration data:', e);
    return {};
  }
}

export async function fetchAndSyncRemoteBuildingData({
  cleanPhone,
  phone,
  selectedAccId,
  isCustomPropScope,
  localFloors,
  deletedTenantIds,
}: {
  cleanPhone: string;
  phone: string | null;
  selectedAccId: string | null;
  isCustomPropScope: boolean;
  localFloors?: Floor[];
  deletedTenantIds: string[];
}): Promise<{
  authInvalid?: boolean;
  property?: PropertyDetails;
  serverFloors?: Floor[];
  localFloors?: Floor[];
}> {
  const selectedAccStr = String(selectedAccId || '').trim();
  const isUuidSelected = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedAccStr);
  const propQuery = selectedAccStr.startsWith('PRP-')
    ? `?property_code=${encodeURIComponent(selectedAccStr)}`
    : isUuidSelected
      ? `?property_id=${encodeURIComponent(selectedAccStr)}`
      : '';
  const url = `${BASE_URL}/api/owner_data/${encodeURIComponent(cleanPhone)}/${propQuery}`;

  try {
    const res = await fetchWithAuth(url).catch(() => null);
    if (res && res.status === 401) {
      return { authInvalid: true };
    }
    if (res && (res.status === 403 || res.status === 404)) {
      return {};
    }
    if (res && res.ok) {
      const data = await res.json().catch(() => null);
      if (data) {
        const step1 = data.step1 || {};
        const step2 = data.step2?.property_details || {};

        const rawPropName =
          step2.property_name ||
          step1.property_name ||
          data.propertyName ||
          data.property_name;
        const oName = step1.name || data.ownerName || data.owner_name || '';
        const location = step2.location || step1.area || data.location || data.address || '';
        const resolvedPhone = (step1.phone || phone || '').replace(/\D/g, '').slice(-10);

        if (resolvedPhone) {
          await safeSetItem('ownerPhone', resolvedPhone);
          await safeSetItem('userPhone', resolvedPhone);
        }
        if (oName) {
          await safeSetItem('ownerName', oName);
        }

        const propName =
          rawPropName && rawPropName.trim() && rawPropName !== oName
            ? rawPropName.trim()
            : oName
              ? `${oName}'s Stay`
              : 'My Stay Property';

        const resolvedPropertyCode =
          step1.property_code || data.property_code || (resolvedPhone ? `PRP-${resolvedPhone}` : '');

        const resolvedBasicRent = step2.basic_rent ?? data.basic_rent ?? data.basicRent ?? '0';
        const resolvedDeposit =
          step2.security_deposit ?? data.security_deposit ?? data.securityDeposit ?? data.deposit ?? '0';
        const resolvedAcExtra =
          step2.ac_extra_charge ?? data.ac_extra_charge ?? data.acExtraCharge ?? data.acCharges ?? '0';

        const property: PropertyDetails = {
          id: resolvedPropertyCode,
          name: propName,
          ownerName: oName || 'Owner',
          ownerPhone: step1.phone || phone || resolvedPhone,
          address: location,
          stayType: parseStayType(data.property_type),
          unreadCount: 0,
          basicRent: resolvedBasicRent,
          securityDeposit: resolvedDeposit,
          acExtraCharge: resolvedAcExtra,
        };

        const rawServerFloors = step2.floors || data.step2?.floors || data.floors;
        const mappedFloors =
          Array.isArray(rawServerFloors) && rawServerFloors.length > 0 ? convertFloors(rawServerFloors) : null;

        let nextServerFloors: Floor[] | undefined;
        let nextLocalFloors = localFloors;
        if (mappedFloors && mappedFloors.length > 0) {
          const preservedFloors = mergeFloorsPreservingTenants(mappedFloors, localFloors, deletedTenantIds);
          nextServerFloors = preservedFloors;
          nextLocalFloors = preservedFloors;
          if (isCustomPropScope && selectedAccId) {
            const safeServerFloors = await sanitizeFloorsForStorage(preservedFloors, selectedAccId);
            await safeSetItem(`@local_floors_data_${selectedAccId}`, JSON.stringify(safeServerFloors), {
              optional: true,
            });
          } else if (resolvedPhone) {
            const safeServerFloors = await sanitizeFloorsForStorage(preservedFloors, resolvedPhone);
            await safeSetItem(getLocalFloorsKey(resolvedPhone), JSON.stringify(safeServerFloors), {
              optional: true,
            });
          }
        }

        const cachePayload = await compactPropertyCachePayload(
          {
            propertyCode: resolvedPropertyCode,
            propertyName: propName,
            ownerName: oName || 'Owner',
            ownerPhone: resolvedPhone || cleanPhone,
            address: location || '',
            stayType: data.property_type || 'Hostel',
            basicRent: resolvedBasicRent,
            securityDeposit: resolvedDeposit,
            deposit: resolvedDeposit,
            depositAmount: resolvedDeposit,
            acExtraCharge: resolvedAcExtra,
            acCharges: resolvedAcExtra,
            coverImage: step2.cover_image || data.cover_image || data.coverImage || '',
            facilities: step2.facilities || data.facilities || [],
            floors: mappedFloors || localFloors || [],
          },
          isCustomPropScope && selectedAccId ? selectedAccId : resolvedPhone || cleanPhone
        );
        const cachePayloadJson = JSON.stringify(cachePayload);

        if (isCustomPropScope && selectedAccId) {
          await safeSetItem(`@registered_property_data_${selectedAccId}`, cachePayloadJson, { optional: true });
        } else if (resolvedPhone) {
          await safeSetItem(`@registered_property_data_${resolvedPhone}`, cachePayloadJson, { optional: true });
        }
        await safeSetItem('@registered_property_data', cachePayloadJson, { optional: true });

        return {
          property,
          serverFloors: nextServerFloors,
          localFloors: nextLocalFloors,
        };
      }
    }
  } catch (err) {
    console.warn('Failed to load owner registration data:', err);
  }

  return {};
}
