import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../../config/app.config';
import { networkState } from '../network/networkState';
import { tokenStorage } from '../storage/tokenStorage';

export type SessionRole = 'OWNER' | 'TENANT';

export interface RefreshAuthOptions {
  role?: SessionRole;
  phone?: string;
  refreshToken?: string;
  timeoutMs?: number;
}

export type RefreshAuthResult =
  | { status: 'ok'; accessToken: string; refreshToken: string; role: SessionRole | null }
  | { status: 'expired'; role: SessionRole | null; error?: string }
  | { status: 'network_error'; role: SessionRole | null; error?: string };

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);

    if (typeof globalThis.atob === 'function') {
      return globalThis.atob(padded);
    }

    let output = '';
    let buffer = 0;
    let bitsCollected = 0;

    for (let i = 0; i < padded.length; i += 1) {
      const ch = padded[i];
      if (ch === '=') break;
      const idx = BASE64_CHARS.indexOf(ch);
      if (idx === -1) continue;
      buffer = (buffer << 6) | idx;
      bitsCollected += 6;
      if (bitsCollected >= 8) {
        bitsCollected -= 8;
        output += String.fromCharCode((buffer >> bitsCollected) & 0xff);
      }
    }
    return output;
  } catch {
    return null;
  }
}

export function decodeJwtPayload(token?: string | null): Record<string, any> | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  const decoded = decodeBase64Url(parts[1]);
  if (!decoded) return null;
  try {
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function isJwtExpired(token?: string | null, skewSeconds = 30): boolean {
  if (!token || typeof token !== 'string') return true;
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}

export function extractRoleFromToken(token?: string | null): SessionRole | null {
  const payload = decodeJwtPayload(token);
  const rawRole = typeof payload?.role === 'string' ? payload.role.toUpperCase() : '';
  if (rawRole === 'OWNER' || rawRole === 'TENANT') {
    return rawRole;
  }
  return null;
}

const normalizeDigits = (phone?: string | null): string =>
  String(phone || '').replace(/\D/g, '').slice(-10);

const inFlightRefreshes = new Map<string, Promise<RefreshAuthResult>>();

async function executeRefreshRequest(
  refreshToken: string,
  timeoutMs: number,
  resolvedRole: SessionRole | null,
  normalizedPhone: string,
  hasExplicitPhone: boolean
): Promise<RefreshAuthResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ refresh: refreshToken }),
      signal: controller.signal,
    });

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      return {
        status: 'expired',
        role: resolvedRole,
        error: `Refresh rejected with status ${response.status}`,
      };
    }

    if (!response.ok) {
      return {
        status: 'network_error',
        role: resolvedRole,
        error: `Server returned status ${response.status}`,
      };
    }

    const json = await response.json().catch(() => null);
    const payload = json?.data ?? json;
    const newAccess: string | undefined = payload?.accessToken || payload?.access;
    const newRefresh: string = payload?.refreshToken || payload?.refresh || refreshToken;

    if (!newAccess) {
      return {
        status: 'expired',
        role: resolvedRole,
        error: 'Refresh response missing accessToken',
      };
    }

    const finalRole = resolvedRole ?? extractRoleFromToken(newAccess);

    if (finalRole === 'OWNER' && normalizedPhone) {
      await tokenStorage.saveOwnerTokensForPhone(normalizedPhone, newAccess, newRefresh);
    } else {
      await tokenStorage.setTokens(
        newAccess,
        newRefresh,
        finalRole ?? undefined,
        normalizedPhone || undefined
      );
    }

    return {
      status: 'ok',
      accessToken: newAccess,
      refreshToken: newRefresh,
      role: finalRole,
    };
  } catch (err: any) {
    return {
      status: 'network_error',
      role: resolvedRole,
      error: String(err?.message || err || 'Network error'),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Single-flight refresh mutex keyed by (role, ownerPhone) so concurrent 401s
 * never double-spend a rotated refresh token and never wipe sessions offline.
 */
export async function refreshAuthTokens(
  options: RefreshAuthOptions = {}
): Promise<RefreshAuthResult> {
  const activeRole = await tokenStorage.getActiveRole();
  const resolvedRole: SessionRole | null = options.role ?? activeRole;
  const hasExplicitPhone = Boolean(options.phone);
  let normalizedPhone = normalizeDigits(options.phone);

  if (resolvedRole === 'OWNER' && !normalizedPhone) {
    normalizedPhone = normalizeDigits(await AsyncStorage.getItem('ownerPhone'));
  }

  const mutexKey = `${resolvedRole || 'ACTIVE'}:${normalizedPhone || 'DEFAULT'}`;
  const existing = inFlightRefreshes.get(mutexKey);
  if (existing) {
    return existing;
  }

  const task = (async (): Promise<RefreshAuthResult> => {
    let tokenToUse = options.refreshToken || null;
    if (!tokenToUse && resolvedRole === 'OWNER' && hasExplicitPhone && normalizedPhone) {
      const phoneTokens = await tokenStorage.getOwnerTokensForPhone(normalizedPhone);
      tokenToUse = phoneTokens.refresh;
    }
    if (!tokenToUse) {
      tokenToUse = await tokenStorage.getRefreshToken(resolvedRole ?? undefined);
    }

    if (!tokenToUse) {
      return {
        status: 'expired',
        role: resolvedRole,
        error: 'No refresh token stored',
      };
    }

    if (isJwtExpired(tokenToUse, 0)) {
      return {
        status: 'expired',
        role: resolvedRole,
        error: 'Refresh token has expired',
      };
    }

    const snap = networkState.getSnapshot().initialized
      ? networkState.getSnapshot()
      : await networkState.refresh();

    if (snap.isOffline) {
      return {
        status: 'network_error',
        role: resolvedRole,
        error: 'Device is offline',
      };
    }

    return executeRefreshRequest(
      tokenToUse,
      options.timeoutMs ?? 8000,
      resolvedRole,
      normalizedPhone,
      hasExplicitPhone
    );
  })().finally(() => {
    inFlightRefreshes.delete(mutexKey);
  });

  inFlightRefreshes.set(mutexKey, task);
  return task;
}
