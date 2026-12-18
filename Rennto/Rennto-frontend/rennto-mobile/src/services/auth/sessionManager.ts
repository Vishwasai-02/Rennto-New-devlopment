import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../../config/app.config';
import { onboardingStorageRepository } from '../../infrastructure/storage/AsyncStorageOnboardingRepository';
import { tokenStorage } from '../storage/tokenStorage';
import {
  decodeJwtPayload,
  isJwtExpired,
  extractRoleFromToken,
  refreshAuthTokens,
} from './sessionRefresh';
import type { SessionRole, RefreshAuthOptions, RefreshAuthResult } from './sessionRefresh';

export {
  decodeJwtPayload,
  isJwtExpired,
  extractRoleFromToken,
  refreshAuthTokens,
};
export type { SessionRole, RefreshAuthOptions, RefreshAuthResult };

export type InitialAppRoute =
  | 'Splash'
  | 'Onboarding'
  | 'RoleSelection'
  | 'TenantDashboard'
  | 'OwnerDashboard';

export interface ResolvedInitialSession {
  isAuthenticated: boolean;
  role: SessionRole | null;
  initialRoute: InitialAppRoute;
  reason: 'authenticated' | 'offline_authenticated' | 'no_session' | 'session_expired';
}

export async function clearExpiredSessionStorage(role: SessionRole | null): Promise<void> {
  if (role === 'OWNER') {
    const expiredPhone = (await AsyncStorage.getItem('ownerPhone').catch(() => null))
      ?.replace(/\D/g, '')
      .slice(-10) || '';
    const expiredAccId = (await AsyncStorage.getItem('selectedAccountId').catch(() => null)) || '';
    await tokenStorage.clearActiveOwnerSessionTokens();

    // Remove only the expired account from loggedInOwnerAccounts; keep other saved accounts intact.
    let hasRemainingAccounts = false;
    try {
      const rawAccs = await AsyncStorage.getItem('loggedInOwnerAccounts');
      if (rawAccs) {
        const parsed = JSON.parse(rawAccs);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const remaining = parsed.filter((acc: any) => {
            const accPhone = String(acc?.phone || acc?.id || '').replace(/\D/g, '').slice(-10);
            if (expiredAccId && String(acc?.id || '') === expiredAccId) return false;
            if (expiredPhone && accPhone && accPhone === expiredPhone) return false;
            return true;
          });
          if (remaining.length > 0) {
            hasRemainingAccounts = true;
            await AsyncStorage.setItem('loggedInOwnerAccounts', JSON.stringify(remaining));
          }
        }
      }
    } catch {
      // Keep fallback removal below if storage is corrupt
    }

    const keysToRemove = [
      'selectedAccountId',
      '@owner_user',
      '@registered_property_data',
      '@local_floors_data',
      '@rennto:current_owner_session',
      '@rennto:current_auth_session',
    ];
    if (!hasRemainingAccounts) {
      keysToRemove.push('loggedInOwnerAccounts');
    }
    await AsyncStorage.multiRemove(keysToRemove).catch(() => {});
  } else if (role === 'TENANT') {
    await tokenStorage.clearTokens('TENANT');
    await AsyncStorage.multiRemove([
      '@tenant_user',
      '@tenant_active_stay',
      '@tenant_profile_data',
      '@tenant_profile_image',
      '@rennto:current_tenant_session',
      '@rennto:current_auth_session',
    ]).catch(() => {});
  } else {
    await tokenStorage.clearTokens();
  }
}

export async function expireSessionAndNotify(role?: SessionRole | null): Promise<void> {
  const resolvedRole = role ?? (await tokenStorage.getActiveRole());
  await clearExpiredSessionStorage(resolvedRole);
  tokenStorage.notifyAuthExpired(resolvedRole);
}

/**
 * Resolves the cold-boot destination before rendering navigation so logged-in
 * users land straight on their dashboard without flashing Splash or RoleSelection.
 */
export async function resolveInitialSession(): Promise<ResolvedInitialSession> {
  let activeRole = await tokenStorage.getActiveRole();

  if (!activeRole) {
    const fallbackAccess = await tokenStorage.getAccessToken();
    const fallbackRefresh = await tokenStorage.getRefreshToken();
    if (!fallbackAccess && !fallbackRefresh) {
      return {
        isAuthenticated: false,
        role: null,
        initialRoute: 'Splash',
        reason: 'no_session',
      };
    }

    const inferredRole =
      extractRoleFromToken(fallbackAccess) || extractRoleFromToken(fallbackRefresh);
    if (inferredRole) {
      await tokenStorage.setActiveRole(inferredRole);
      activeRole = inferredRole;
    } else {
      await tokenStorage.clearTokens();
      return {
        isAuthenticated: false,
        role: null,
        initialRoute: 'Splash',
        reason: 'no_session',
      };
    }
  }

  const [accessToken, refreshToken] = await Promise.all([
    tokenStorage.getAccessToken(activeRole),
    tokenStorage.getRefreshToken(activeRole),
  ]);

  if (!accessToken && !refreshToken) {
    await tokenStorage.setActiveRole(null);
    return {
      isAuthenticated: false,
      role: null,
      initialRoute: 'Splash',
      reason: 'no_session',
    };
  }

  const dashboardRoute: InitialAppRoute =
    activeRole === 'OWNER' ? 'OwnerDashboard' : 'TenantDashboard';

  if (accessToken && !isJwtExpired(accessToken, 30)) {
    return {
      isAuthenticated: true,
      role: activeRole,
      initialRoute: dashboardRoute,
      reason: 'authenticated',
    };
  }

  if (!refreshToken || isJwtExpired(refreshToken, 0)) {
    await clearExpiredSessionStorage(activeRole);
    const onboardingSession = await onboardingStorageRepository.getSession();
    return {
      isAuthenticated: false,
      role: null,
      initialRoute: onboardingSession.hasCompletedGeneralOnboarding ? 'RoleSelection' : 'Splash',
      reason: 'session_expired',
    };
  }

  const refreshRes = await refreshAuthTokens({
    role: activeRole,
    refreshToken,
    timeoutMs: 5000,
  });

  if (refreshRes.status === 'ok') {
    return {
      isAuthenticated: true,
      role: activeRole,
      initialRoute: dashboardRoute,
      reason: 'authenticated',
    };
  }

  if (refreshRes.status === 'expired') {
    await clearExpiredSessionStorage(activeRole);
    const onboardingSession = await onboardingStorageRepository.getSession();
    return {
      isAuthenticated: false,
      role: null,
      initialRoute: onboardingSession.hasCompletedGeneralOnboarding ? 'RoleSelection' : 'Splash',
      reason: 'session_expired',
    };
  }

  // Refresh token is still valid locally and network is unreachable: keep session active offline.
  return {
    isAuthenticated: true,
    role: activeRole,
    initialRoute: dashboardRoute,
    reason: 'offline_authenticated',
  };
}

export async function markAuthenticatedOnboardingState(
  role: 'owner' | 'tenant'
): Promise<void> {
  try {
    const session = await onboardingStorageRepository.getSession();
    session.completeGeneralOnboarding();
    session.chooseRole(role);
    await onboardingStorageRepository.saveSession(session);
  } catch (error) {
    console.warn('[sessionManager] Failed to persist onboarding role state:', error);
  }
}

export async function revokeTenantRefreshToken(): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const refresh = await tokenStorage.getRefreshToken('TENANT');
    if (!refresh) return;
    await fetch(`${API_BASE_URL}/auth/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ refresh }),
      signal: controller.signal,
    });
  } catch {
    // Best-effort server logout
  } finally {
    clearTimeout(timer);
  }
}
