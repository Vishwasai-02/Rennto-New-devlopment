import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/app.config';
import { tokenStorage } from '../services/storage/tokenStorage';
import {
  BLOCKED_TENANTS_KEY,
  getLocalFloorsKey,
  LOCAL_FLOORS_KEY,
} from './building/buildingUtils';
import type { OwnerAccount } from './OwnerAccountContext';
import {
  normalizeOwnerPhone,
  fetchWithTimeout,
  OwnerCheckResult,
  LivePropertiesResult,
  checkOwnerRegisteredOnServer,
  fetchLiveOwnerPropertiesForPhone,
  buildClaimedCodesByPhone,
  reconcileOwnerAccountWithProperties,
} from './ownerAccountMapper';

export { normalizeOwnerPhone };

const REGISTERED_OWNERS_KEY = '@rennto:registered_owners';
const ACTIVE_OWNER_SESSION_KEYS = [
  'userToken',
  'userRole',
  'selectedAccountId',
  'ownerPhone',
  'userPhone',
  'ownerName',
  '@owner_token',
  '@owner_user',
  '@token',
  '@user',
  '@registered_property_data',
  LOCAL_FLOORS_KEY,
  BLOCKED_TENANTS_KEY,
  '@owner_profile_image',
  'ownerProfileImage',
  '@owner_property_images',
  '@rennto:current_owner_session',
  '@rennto:current_auth_session',
  '@rennto_owner_announcements',
];

/**
 * Best-effort server logout for a single owner phone's refresh token.
 */
export async function revokeOwnerRefreshToken(phone?: string | null): Promise<void> {
  try {
    const cleanPhone = normalizeOwnerPhone(phone);
    const { refresh } = cleanPhone
      ? await tokenStorage.getOwnerTokensForPhone(cleanPhone)
      : { refresh: await tokenStorage.getRefreshToken('OWNER') };
    if (!refresh) return;
    await fetchWithTimeout(
      `${API_BASE_URL}/auth/logout/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refresh }),
      },
      3000
    );
  } catch {
    // Non-blocking best-effort revocation
  }
}

/**
 * Remove stale cached property, floor, session, and token data for deleted or invalidated owner accounts.
 */
export async function purgeOwnerAccountLocalData({
  phones,
  accountIds = [],
  clearActiveSession = false,
  clearAccountsList = false,
}: {
  phones: string[];
  accountIds?: string[];
  clearActiveSession?: boolean;
  clearAccountsList?: boolean;
}): Promise<void> {
  const cleanPhones = Array.from(
    new Set(phones.map((p) => normalizeOwnerPhone(p)).filter((p) => p.length === 10))
  );
  const cleanIds = Array.from(
    new Set(accountIds.map((id) => String(id || '').trim()).filter(Boolean))
  );

  if (cleanPhones.length > 0) {
    await tokenStorage.clearOwnerTokensForPhones(cleanPhones);
  }
  if (clearActiveSession) {
    await tokenStorage.clearTokens('OWNER');
  }

  const keysToRemove = new Set<string>();
  for (const accId of cleanIds) {
    keysToRemove.add(`@registered_property_data_${accId}`);
    keysToRemove.add(`@local_floors_data_${accId}`);
  }
  for (const cleanPhone of cleanPhones) {
    keysToRemove.add(`@registered_property_data_${cleanPhone}`);
    keysToRemove.add(getLocalFloorsKey(cleanPhone));
    keysToRemove.add(`@rennto_owner_announcements_${cleanPhone}`);
    keysToRemove.add(`@owner_property_images_${cleanPhone}`);
  }
  if (clearActiveSession) {
    for (const key of ACTIVE_OWNER_SESSION_KEYS) {
      keysToRemove.add(key);
    }
  }
  if (clearAccountsList) {
    keysToRemove.add('loggedInOwnerAccounts');
  }

  if (keysToRemove.size > 0) {
    await AsyncStorage.multiRemove(Array.from(keysToRemove)).catch(() => {});
  }

  if (cleanPhones.length > 0) {
    try {
      const rawOwners = await AsyncStorage.getItem(REGISTERED_OWNERS_KEY);
      if (rawOwners) {
        const parsed = JSON.parse(rawOwners);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(
            (u: any) => !cleanPhones.includes(normalizeOwnerPhone(u?.phone || u?.mobile))
          );
          if (filtered.length !== parsed.length) {
            await AsyncStorage.setItem(REGISTERED_OWNERS_KEY, JSON.stringify(filtered));
          }
        }
      }
    } catch {
      // Non-fatal cleanup
    }
  }
}

export interface AccountValidationResult {
  accounts: OwnerAccount[];
  changed: boolean;
  activeInvalidated: boolean;
  reachable: boolean;
}

/**
 * Reconcile cached device accounts with the live backend database.
 * Keeps cached data intact when the backend is unreachable (offline mode),
 * and prunes deleted accounts/properties when the backend confirms they no longer exist.
 */
export async function validateAccountsAgainstBackend(
  localAccounts: OwnerAccount[]
): Promise<AccountValidationResult> {
  if (!Array.isArray(localAccounts) || localAccounts.length === 0) {
    return { accounts: [], changed: false, activeInvalidated: false, reachable: true };
  }

  const activePhone = normalizeOwnerPhone(await AsyncStorage.getItem('ownerPhone'));
  const uniquePhones = Array.from(
    new Set(
      localAccounts
        .map((acc) => normalizeOwnerPhone(acc?.phone || acc?.id))
        .filter((p) => p.length === 10)
    )
  );

  const phoneChecks = new Map<
    string,
    {
      check: OwnerCheckResult;
      propsResult?: LivePropertiesResult;
    }
  >();

  let anyReachable = false;
  await Promise.all(
    uniquePhones.map(async (cleanPhone) => {
      const check = await checkOwnerRegisteredOnServer(cleanPhone);
      if (check !== 'unreachable') {
        anyReachable = true;
      }
      if (check !== 'registered') {
        phoneChecks.set(cleanPhone, { check });
        return;
      }
      const propsResult = await fetchLiveOwnerPropertiesForPhone(cleanPhone);
      if (propsResult.status !== 'unreachable') {
        anyReachable = true;
      }
      phoneChecks.set(cleanPhone, { check, propsResult });
    })
  );

  const removedPhones: string[] = [];
  const removedAccountIds: string[] = [];
  const emptyPropPhones: string[] = [];
  const nextAccounts: OwnerAccount[] = [];
  let changed = false;

  const claimedCodesByPhone = buildClaimedCodesByPhone(localAccounts, phoneChecks);

  for (const acc of localAccounts) {
    const cleanPhone = normalizeOwnerPhone(acc?.phone || acc?.id);
    if (!cleanPhone) {
      changed = true;
      if (acc?.id) removedAccountIds.push(String(acc.id));
      continue;
    }

    const info = phoneChecks.get(cleanPhone);
    if (!info || info.check === 'unreachable') {
      nextAccounts.push(acc);
      continue;
    }

    if (info.check === 'not_registered') {
      removedPhones.push(cleanPhone);
      if (acc?.id) removedAccountIds.push(String(acc.id));
      changed = true;
      continue;
    }

    const propsRes = info.propsResult;
    if (!propsRes || propsRes.status === 'unreachable') {
      nextAccounts.push(acc);
      continue;
    }

    if (propsRes.status === 'invalid_token') {
      removedPhones.push(cleanPhone);
      if (acc?.id) removedAccountIds.push(String(acc.id));
      changed = true;
      continue;
    }

    if (propsRes.status === 'no_token') {
      nextAccounts.push(acc);
      continue;
    }

    const serverProps = propsRes.properties;
    if (serverProps.length === 0) {
      emptyPropPhones.push(cleanPhone);
      if (acc?.id && String(acc.id).startsWith('PRP-')) {
        removedAccountIds.push(String(acc.id));
        changed = true;
        continue;
      }
      if (acc.property_name || acc.location || acc.property_image) {
        changed = true;
        nextAccounts.push({
          ...acc,
          property_name: undefined,
          location: undefined,
          property_image: undefined,
        });
      } else {
        nextAccounts.push(acc);
      }
      continue;
    }

    const reconciled = reconcileOwnerAccountWithProperties(
      acc,
      cleanPhone,
      serverProps,
      claimedCodesByPhone
    );
    if (!reconciled.matched) {
      if (reconciled.accIdStr) removedAccountIds.push(reconciled.accIdStr);
      changed = true;
      continue;
    }

    if (reconciled.changed) {
      changed = true;
    }
    nextAccounts.push(reconciled.updatedAcc);
  }

  // Ensure all additional live properties owned by already-logged-in phones appear in Switch Account
  for (const [cleanPhone, info] of phoneChecks.entries()) {
    if (info.check !== 'registered' || info.propsResult?.status !== 'ok') continue;
    const serverProps = info.propsResult.properties || [];
    if (serverProps.length === 0) continue;

    const templateAcc = nextAccounts.find((a) => normalizeOwnerPhone(a.phone || a.id) === cleanPhone);
    for (const sp of serverProps) {
      const spCode = sp?.propertyCode ? String(sp.propertyCode) : '';
      const spId = sp?.id ? String(sp.id) : '';
      const alreadyPresent = nextAccounts.some(
        (a) =>
          (spCode && String(a.id) === spCode) ||
          (spId && String(a.id) === spId)
      );
      if (alreadyPresent) continue;

      const spImg =
        sp?.coverImage ||
        (Array.isArray(sp?.galleryImages) ? sp.galleryImages[0] : undefined) ||
        undefined;
      const rawStatus = String(sp?.status || 'ACTIVE').toUpperCase();
      const mappedStatus =
        rawStatus === 'SUSPENDED' || rawStatus === 'REJECTED'
          ? 'suspend'
          : rawStatus === 'PENDING' || rawStatus === 'UNDER_REVIEW' || rawStatus === 'DRAFT'
            ? 'pending'
            : 'active';
      nextAccounts.push({
        id: spCode || spId || `owner_${cleanPhone}`,
        phone: cleanPhone,
        name: templateAcc?.name || sp?.ownerName || 'Owner',
        owner_name: templateAcc?.owner_name || sp?.ownerName || 'Owner',
        property_name: sp?.name || templateAcc?.property_name || 'My Stay',
        location: sp?.locationName || sp?.city || '',
        property_type: sp?.stayType || sp?.propertyType || 'Hostel',
        property_image: typeof spImg === 'string' && !spImg.startsWith('data:image') ? spImg : undefined,
        profileImage: templateAcc?.profileImage || null,
        status: mappedStatus,
        lastLogin: templateAcc?.lastLogin || new Date().toISOString(),
      });
      changed = true;
    }
  }

  const activeInvalidated =
    (Boolean(activePhone) && removedPhones.includes(activePhone)) ||
    (anyReachable && nextAccounts.length === 0 && localAccounts.length > 0);

  if (removedPhones.length > 0 || removedAccountIds.length > 0 || activeInvalidated) {
    await purgeOwnerAccountLocalData({
      phones: removedPhones,
      accountIds: removedAccountIds,
      clearActiveSession: activeInvalidated,
      clearAccountsList: nextAccounts.length === 0,
    });
  }

  if (emptyPropPhones.length > 0) {
    const stalePropKeys: string[] = [];
    for (const p of emptyPropPhones) {
      stalePropKeys.push(`@registered_property_data_${p}`, getLocalFloorsKey(p));
      if (p === activePhone) {
        stalePropKeys.push('@registered_property_data', LOCAL_FLOORS_KEY);
      }
    }
    await AsyncStorage.multiRemove(stalePropKeys).catch(() => {});
  }

  return {
    accounts: nextAccounts,
    changed,
    activeInvalidated,
    reachable: anyReachable,
  };
}
