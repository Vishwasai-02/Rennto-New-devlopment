import { API_BASE_URL } from '../config/app.config';
import { tokenStorage } from '../services/storage/tokenStorage';
import { refreshAuthTokens } from '../services/auth/sessionManager';
import type { OwnerAccount } from './OwnerAccountContext';

export const REQUEST_TIMEOUT_MS = 4000;

export const normalizeOwnerPhone = (phone?: string | null): string =>
  String(phone || '').replace(/\D/g, '').slice(-10);

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export type OwnerCheckResult = 'registered' | 'not_registered' | 'unreachable';

export async function checkOwnerRegisteredOnServer(cleanPhone: string): Promise<OwnerCheckResult> {
  try {
    const url = `${API_BASE_URL}/auth/check/?mobile=${encodeURIComponent(cleanPhone)}&role=OWNER`;
    const res = await fetchWithTimeout(url, { method: 'GET' });
    if (res.status >= 500) {
      return 'unreachable';
    }
    if (!res.ok) {
      return 'unreachable';
    }
    const json = await res.json().catch(() => null);
    const data = json?.data ?? json;
    if (!data || typeof data !== 'object') {
      return 'unreachable';
    }
    const isRegistered =
      data.isOwnerRegistered !== undefined
        ? Boolean(data.isOwnerRegistered)
        : Boolean(data.isRegistered);
    return isRegistered ? 'registered' : 'not_registered';
  } catch {
    return 'unreachable';
  }
}

export interface LivePropertiesResult {
  status: 'ok' | 'invalid_token' | 'no_token' | 'unreachable';
  properties: any[];
}

export async function fetchLiveOwnerPropertiesForPhone(cleanPhone: string): Promise<LivePropertiesResult> {
  try {
    const { access, refresh } = await tokenStorage.getOwnerTokensForPhone(cleanPhone);
    if (!access && !refresh) {
      return { status: 'no_token', properties: [] };
    }

    const requestProperties = async (token: string, page = 0) =>
      fetchWithTimeout(`${API_BASE_URL}/owners/me/properties/?page=${page}&size=100`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

    let activeToken = access;
    let res: Response | null = null;
    if (activeToken) {
      res = await requestProperties(activeToken, 0);
    }

    if (!res || res.status === 401) {
      if (!refresh) {
        return { status: 'invalid_token', properties: [] };
      }
      const refreshRes = await refreshAuthTokens({
        role: 'OWNER',
        phone: cleanPhone,
        refreshToken: refresh,
        timeoutMs: REQUEST_TIMEOUT_MS,
      });
      if (refreshRes.status === 'network_error') {
        return { status: 'unreachable', properties: [] };
      }
      if (refreshRes.status === 'expired') {
        return { status: 'invalid_token', properties: [] };
      }
      activeToken = refreshRes.accessToken;
      res = await requestProperties(activeToken, 0);
    }

    if (res.status === 401) {
      return { status: 'invalid_token', properties: [] };
    }
    if (!res.ok) {
      return { status: 'unreachable', properties: [] };
    }

    const body = await res.json().catch(() => null);
    const list = Array.isArray(body?.data) ? [...body.data] : Array.isArray(body) ? [...body] : [];
    const totalPages = Number(body?.pagination?.totalPages ?? 1);
    if (activeToken && totalPages > 1) {
      const limit = Math.min(totalPages, 10);
      for (let p = 1; p < limit; p++) {
        const nextRes = await requestProperties(activeToken, p);
        if (!nextRes.ok) break;
        const nextBody = await nextRes.json().catch(() => null);
        if (Array.isArray(nextBody?.data)) {
          list.push(...nextBody.data);
        }
      }
    }
    return { status: 'ok', properties: list };
  } catch {
    return { status: 'unreachable', properties: [] };
  }
}

export const isDefaultPhoneAccountId = (id: string | undefined, cleanPhone: string): boolean => {
  const safeId = String(id || '').trim();
  return !safeId || safeId === `owner_${cleanPhone}` || safeId === `PRP-${cleanPhone}`;
};

export function buildClaimedCodesByPhone(
  localAccounts: OwnerAccount[],
  phoneChecks: Map<string, { check: OwnerCheckResult; propsResult?: LivePropertiesResult }>
): Map<string, Set<string>> {
  // Track claimed property codes per phone so default owner_<phone> accounts don't duplicate PRP- entries
  const claimedCodesByPhone = new Map<string, Set<string>>();
  for (const acc of localAccounts) {
    const cleanPhone = normalizeOwnerPhone(acc?.phone || acc?.id);
    const info = phoneChecks.get(cleanPhone);
    if (info?.propsResult?.status === 'ok' && acc?.id && String(acc.id).startsWith('PRP-')) {
      const set = claimedCodesByPhone.get(cleanPhone) || new Set<string>();
      set.add(String(acc.id));
      claimedCodesByPhone.set(cleanPhone, set);
    }
  }
  return claimedCodesByPhone;
}

export function reconcileOwnerAccountWithProperties(
  acc: OwnerAccount,
  cleanPhone: string,
  serverProps: any[],
  claimedCodesByPhone: Map<string, Set<string>>
): { matched: true; updatedAcc: OwnerAccount; changed: boolean } | { matched: false; accIdStr: string } {
  const accIdStr = String(acc?.id || '');
  let matchedProp = serverProps.find(
    (p: any) =>
      (p?.propertyCode && String(p.propertyCode) === accIdStr) ||
      (p?.id && String(p.id) === accIdStr)
  );

  if (!matchedProp && isDefaultPhoneAccountId(accIdStr, cleanPhone)) {
    const claimed = claimedCodesByPhone.get(cleanPhone);
    matchedProp =
      serverProps.find((p: any) => p?.propertyCode && !claimed?.has(String(p.propertyCode))) ||
      serverProps[0];
  }

  if (!matchedProp) {
    return { matched: false, accIdStr };
  }

  const resolvedId =
    isDefaultPhoneAccountId(accIdStr, cleanPhone) && matchedProp.propertyCode
      ? String(matchedProp.propertyCode)
      : acc.id;

  const updatedAcc: OwnerAccount = {
    ...acc,
    id: resolvedId,
    phone: cleanPhone,
    owner_name: matchedProp.ownerName || acc.owner_name || acc.name,
    name: matchedProp.ownerName || acc.name || acc.owner_name,
    property_name: matchedProp.name || acc.property_name,
    location: matchedProp.locationName || '',
    property_type: matchedProp.stayType || matchedProp.propertyType || acc.property_type,
    property_image: matchedProp.coverImage || undefined,
    status:
      String(matchedProp.status || '').toUpperCase() === 'SUSPENDED'
        ? 'suspend'
        : acc.status === 'pending'
          ? 'active'
          : acc.status || 'active',
  };

  const changed =
    updatedAcc.id !== acc.id ||
    updatedAcc.property_name !== acc.property_name ||
    updatedAcc.location !== acc.location ||
    updatedAcc.owner_name !== acc.owner_name ||
    updatedAcc.property_image !== acc.property_image;

  return { matched: true, updatedAcc, changed };
}
