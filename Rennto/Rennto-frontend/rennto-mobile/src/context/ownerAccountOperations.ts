import AsyncStorage from '@react-native-async-storage/async-storage';
import { compactOwnerAccountsForStorage, safeSetItem } from '../services/storage/asyncStorageSafe';
import { tokenStorage } from '../services/storage/tokenStorage';
import { clearGlobalAuthHeader } from '../services/api/apiClient';
import { cancelOwnerQueries, clearOwnerQueryCache } from '../services/query/queryClient';
import { getLocalFloorsKey, LOCAL_FLOORS_KEY } from './building/buildingUtils';
import {
  normalizeOwnerPhone,
  purgeOwnerAccountLocalData,
  revokeOwnerRefreshToken,
  validateAccountsAgainstBackend,
} from './ownerAccountSync';
import type { LogoutActiveAccountResult, OwnerAccount } from './OwnerAccountContext';

export async function loadOwnerAccountsOperation(
  setAccounts: (accounts: OwnerAccount[]) => void,
  setSelectedAccount: (account: OwnerAccount | null) => void
): Promise<OwnerAccount[]> {
  try {
    const activeRole = await tokenStorage.getActiveRole();
    const [activeOwnerToken, activeOwnerRefresh] = await Promise.all([
      tokenStorage.getAccessToken('OWNER'),
      tokenStorage.getRefreshToken('OWNER'),
    ]);
    if (activeRole !== 'OWNER' || (!activeOwnerToken && !activeOwnerRefresh)) {
      setAccounts([]);
      setSelectedAccount(null);
      return [];
    }

    const raw = await AsyncStorage.getItem('loggedInOwnerAccounts');
    if (raw) {
      const parsed: OwnerAccount[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const validation = await validateAccountsAgainstBackend(parsed);
        if (validation.changed) {
          if (validation.accounts.length > 0) {
            const compacted = await compactOwnerAccountsForStorage(validation.accounts);
            await safeSetItem('loggedInOwnerAccounts', JSON.stringify(compacted), { optional: true });
          } else {
            await AsyncStorage.removeItem('loggedInOwnerAccounts').catch(() => {});
          }
        }

        if (validation.accounts.length === 0) {
          setAccounts([]);
          setSelectedAccount(null);
          if (validation.activeInvalidated) {
            tokenStorage.notifyAuthExpired('OWNER');
          }
          return [];
        }

        setAccounts(validation.accounts);
        const selId = await AsyncStorage.getItem('selectedAccountId');
        const activePhone = normalizeOwnerPhone(await AsyncStorage.getItem('ownerPhone'));
        const found =
          validation.accounts.find(a => a.id === selId) ||
          (activePhone
            ? validation.accounts.find(a => normalizeOwnerPhone(a.phone) === activePhone)
            : undefined) ||
          validation.accounts[0];
        setSelectedAccount(found);
        if (found?.id && found.id !== selId) {
          await safeSetItem('selectedAccountId', found.id, { optional: true });
        }
        if (validation.activeInvalidated) {
          tokenStorage.notifyAuthExpired('OWNER');
        }
        return validation.accounts;
      }
    }

    let phone = await AsyncStorage.getItem('ownerPhone');
    if (!phone) {
      const userRaw = await AsyncStorage.getItem('@owner_user');
      if (userRaw) {
        try {
          const u = JSON.parse(userRaw);
          phone = u.mobile || u.phone;
        } catch {}
      }
    }

    if (phone) {
      const cleanPhone = normalizeOwnerPhone(phone);
      if (!cleanPhone) {
        setAccounts([]);
        setSelectedAccount(null);
        return [];
      }
      const name = (await AsyncStorage.getItem('ownerName')) || 'Owner';
      let propName = 'My Stay';
      let loc = '';
      let propCode = `owner_${cleanPhone}`;
      let propType = 'Hostel';
      let propImg: string | undefined;

      const regRaw =
        (await AsyncStorage.getItem(`@registered_property_data_${cleanPhone}`)) ||
        (await AsyncStorage.getItem('@registered_property_data'));
      if (regRaw) {
        try {
          const reg = JSON.parse(regRaw);
          if (reg.propertyName) propName = reg.propertyName;
          if (reg.address || reg.location) loc = reg.address || reg.location;
          if (reg.propertyCode || reg.id) propCode = reg.propertyCode || reg.id;
          if (reg.stayType) propType = reg.stayType;
          if (reg.coverImage || reg.galleryImages?.[0]) {
            propImg = reg.coverImage || reg.galleryImages?.[0];
          }
        } catch {}
      }

      const profImg =
        (await AsyncStorage.getItem('@owner_profile_image')) ||
        (await AsyncStorage.getItem('ownerProfileImage'));

      const currentAcc: OwnerAccount = {
        id: propCode,
        name,
        owner_name: name,
        phone: cleanPhone,
        property_name: propName,
        location: loc,
        property_type: propType,
        property_image: propImg,
        profileImage: profImg || null,
        status: 'active',
      };

      await tokenStorage.snapshotOwnerTokensForPhone(cleanPhone);

      const validation = await validateAccountsAgainstBackend([currentAcc]);
      if (validation.accounts.length === 0) {
        setAccounts([]);
        setSelectedAccount(null);
        if (validation.activeInvalidated) {
          tokenStorage.notifyAuthExpired('OWNER');
        }
        return [];
      }

      const compacted = await compactOwnerAccountsForStorage(validation.accounts);
      setAccounts(compacted);
      const firstAcc = compacted[0] || validation.accounts[0];
      setSelectedAccount(firstAcc);
      await safeSetItem('loggedInOwnerAccounts', JSON.stringify(compacted), { optional: true });
      await safeSetItem('selectedAccountId', firstAcc.id, { optional: true });
      return compacted;
    }
  } catch (e) {
    console.log('Error loading accounts:', e);
  }
  setAccounts([]);
  setSelectedAccount(null);
  return [];
}

export async function activateOwnerAccountSessionOperation(
  resolvedTarget: OwnerAccount,
  setSelectedAccount: (account: OwnerAccount | null) => void,
  options: { snapshotPrevPhone?: boolean } = {}
): Promise<void> {
  const targetPhone = normalizeOwnerPhone(resolvedTarget.phone);
  const prevPhone = normalizeOwnerPhone(await AsyncStorage.getItem('ownerPhone'));

  if (options.snapshotPrevPhone && prevPhone && targetPhone && prevPhone !== targetPhone) {
    await tokenStorage.snapshotOwnerTokensForPhone(prevPhone);
  }
  clearGlobalAuthHeader();
  cancelOwnerQueries();
  if (targetPhone && (targetPhone !== prevPhone || !options.snapshotPrevPhone)) {
    const activated = await tokenStorage.activateOwnerTokensForPhone(targetPhone);
    if (!activated && targetPhone !== prevPhone) {
      // Do not clear ACTIVE_ROLE or wipe other saved accounts; attempt refresh if available
      const { refreshAuthTokens } = await import('../services/auth/sessionManager');
      const refreshRes = await refreshAuthTokens({ role: 'OWNER', phone: targetPhone, timeoutMs: 5000 }).catch(() => null);
      if (refreshRes?.status === 'ok') {
        await tokenStorage.activateOwnerTokensForPhone(targetPhone);
      }
    }
  }

  setSelectedAccount(resolvedTarget);
  const targetName = resolvedTarget.owner_name || resolvedTarget.name || 'Owner';
  const writes: Promise<any>[] = [
    safeSetItem('selectedAccountId', resolvedTarget.id),
    safeSetItem('ownerName', targetName),
  ];

  if (targetPhone) {
    const sessionPayload = JSON.stringify({
      user: {
        phone: targetPhone,
        fullName: targetName,
        role: 'owner',
        registeredAt: resolvedTarget.lastLogin || new Date().toISOString(),
      },
    });
    const accIdStr = String(resolvedTarget.id || '').trim();
    const isUuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accIdStr);
    const isCustomPropScope = Boolean(
      accIdStr &&
        ((accIdStr.startsWith('PRP-') && accIdStr !== `PRP-${targetPhone}`) || isUuidId)
    );

    writes.push(
      safeSetItem('ownerPhone', targetPhone),
      safeSetItem('userPhone', targetPhone),
      safeSetItem(
        '@owner_user',
        JSON.stringify({
          mobile: targetPhone,
          phone: targetPhone,
          role: 'owner',
          name: targetName,
        })
      ),
      safeSetItem('@rennto:current_owner_session', sessionPayload, { optional: true }),
      safeSetItem('@rennto:current_auth_session', sessionPayload, { optional: true })
    );

    const [scopedReg, scopedFloors] = await Promise.all([
      isCustomPropScope
        ? AsyncStorage.getItem(`@registered_property_data_${accIdStr}`)
        : AsyncStorage.getItem(`@registered_property_data_${targetPhone}`),
      isCustomPropScope
        ? AsyncStorage.getItem(`@local_floors_data_${accIdStr}`)
        : AsyncStorage.getItem(getLocalFloorsKey(targetPhone)),
    ]);

    writes.push(
      scopedReg
        ? safeSetItem('@registered_property_data', scopedReg, { optional: true })
        : AsyncStorage.removeItem('@registered_property_data').catch(() => {}),
      scopedFloors
        ? safeSetItem(LOCAL_FLOORS_KEY, scopedFloors, { optional: true })
        : AsyncStorage.removeItem(LOCAL_FLOORS_KEY).catch(() => {})
    );
  }

  if (resolvedTarget.profileImage) {
    writes.push(
      safeSetItem('@owner_profile_image', resolvedTarget.profileImage, { optional: true }),
      safeSetItem('ownerProfileImage', resolvedTarget.profileImage, { optional: true })
    );
  } else {
    writes.push(
      AsyncStorage.multiRemove(['@owner_profile_image', 'ownerProfileImage']).catch(() => {})
    );
  }

  await Promise.all(writes);
}

export async function logoutActiveOwnerAccountOperation({
  accounts,
  selectedAccount,
  setAccounts,
  setSelectedAccount,
  activateAccountSession,
  onResetBuildingData,
}: {
  accounts: OwnerAccount[];
  selectedAccount: OwnerAccount | null;
  setAccounts: (accounts: OwnerAccount[]) => void;
  setSelectedAccount: (account: OwnerAccount | null) => void;
  activateAccountSession: (
    resolvedTarget: OwnerAccount,
    options?: { snapshotPrevPhone?: boolean }
  ) => Promise<void>;
  onResetBuildingData?: () => void;
}): Promise<LogoutActiveAccountResult> {
  let currentList = accounts;
  if (!Array.isArray(currentList) || currentList.length === 0) {
    try {
      const raw = await AsyncStorage.getItem('loggedInOwnerAccounts');
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        currentList = parsed;
      }
    } catch {
      currentList = [];
    }
  }

  const selId = selectedAccount?.id || (await AsyncStorage.getItem('selectedAccountId')) || '';
  const activePhone = normalizeOwnerPhone(
    selectedAccount?.phone || (await AsyncStorage.getItem('ownerPhone'))
  );

  const activeAcc =
    currentList.find(a => selId && a.id === selId) ||
    currentList.find(a => activePhone && normalizeOwnerPhone(a.phone) === activePhone) ||
    selectedAccount ||
    null;

  const remaining = currentList.filter(a => {
    if (activeAcc?.id && a.id === activeAcc.id) return false;
    if (!activeAcc && selId && a.id === selId) return false;
    if (!activeAcc && !selId && activePhone && normalizeOwnerPhone(a.phone) === activePhone) {
      return false;
    }
    return true;
  });

  const loggedOutPhone = normalizeOwnerPhone(activeAcc?.phone || activePhone);

  if (remaining.length > 0) {
    const validation = await validateAccountsAgainstBackend(remaining);
    const validRemaining = validation.accounts;

    if (validRemaining.length > 0) {
      const phoneStillInUse = Boolean(
        loggedOutPhone &&
          validRemaining.some(a => normalizeOwnerPhone(a.phone) === loggedOutPhone)
      );

      if (!phoneStillInUse && loggedOutPhone) {
        revokeOwnerRefreshToken(loggedOutPhone).catch(() => {});
      }

      await purgeOwnerAccountLocalData({
        phones: !phoneStillInUse && loggedOutPhone ? [loggedOutPhone] : [],
        accountIds: activeAcc?.id ? [activeAcc.id] : [],
        clearActiveSession: false,
        clearAccountsList: false,
      });

      const nextCandidates = validRemaining.filter(
        a => a.status !== 'suspend' && a.status !== 'pending'
      );
      const pickPool = nextCandidates.length > 0 ? nextCandidates : validRemaining;
      let nextTarget = pickPool[0];
      for (const candidate of pickPool) {
        const cPhone = normalizeOwnerPhone(candidate.phone);
        const tokens = await tokenStorage.getOwnerTokensForPhone(cPhone);
        if (tokens.access || tokens.refresh) {
          nextTarget = candidate;
          break;
        }
      }

      const compacted = await compactOwnerAccountsForStorage(validRemaining);
      await safeSetItem('loggedInOwnerAccounts', JSON.stringify(compacted), { optional: true });
      setAccounts(compacted);

      const resolvedNext =
        compacted.find(a => a.id === nextTarget.id) || compacted[0] || nextTarget;
      await activateAccountSession(resolvedNext, { snapshotPrevPhone: false });
      return { loggedOutAll: false, nextAccount: resolvedNext };
    }
  }

  // No other accounts remaining -> full logout
  const allPhones = [
    loggedOutPhone,
    ...currentList.map(a => normalizeOwnerPhone(a.phone)),
  ].filter(Boolean);
  const allIds = [
    activeAcc?.id || '',
    ...currentList.map(a => String(a.id || '')),
  ].filter(Boolean);

  if (loggedOutPhone) {
    revokeOwnerRefreshToken(loggedOutPhone).catch(() => {});
  }
  clearGlobalAuthHeader();
  clearOwnerQueryCache();
  onResetBuildingData?.();
  await purgeOwnerAccountLocalData({
    phones: allPhones,
    accountIds: allIds,
    clearActiveSession: true,
    clearAccountsList: true,
  });
  setAccounts([]);
  setSelectedAccount(null);
  return { loggedOutAll: true, nextAccount: null };
}
