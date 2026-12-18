import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../api/authApi';
import { API_BASE_URL } from '../api/apiClient';
import { tokenStorage } from '../storage/tokenStorage';
import { safeSetItem } from '../storage/asyncStorageSafe';
import { markAuthenticatedOnboardingState } from './sessionManager';
import { demoOtpNotifier } from './demoOtpNotifier';

export interface UserProfile {
  phone: string;
  fullName: string;
  role: 'tenant' | 'owner';
  registeredAt: string;
}

export interface AuthSession {
  user: UserProfile;
}

const STORAGE_KEYS = {
  TENANTS: '@rennto:registered_tenants',
  OWNERS: '@rennto:registered_owners',
  SESSION: '@rennto:current_auth_session',
  OWNER_SESSION: '@rennto:current_owner_session',
  TENANT_SESSION: '@rennto:current_tenant_session',
};

// No fake demo users; live users are stored upon registration
const DEFAULT_TENANTS: UserProfile[] = [];
const DEFAULT_OWNERS: UserProfile[] = [];

class MockAuthService {
  private async getStoredUsers(role: 'tenant' | 'owner'): Promise<UserProfile[]> {
    try {
      const key = role === 'tenant' ? STORAGE_KEYS.TENANTS : STORAGE_KEYS.OWNERS;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        return JSON.parse(data);
      }
      const initial = role === 'tenant' ? DEFAULT_TENANTS : DEFAULT_OWNERS;
      await AsyncStorage.setItem(key, JSON.stringify(initial));
      return initial;
    } catch {
      return role === 'tenant' ? DEFAULT_TENANTS : DEFAULT_OWNERS;
    }
  }

  public async isUserRegistered(role: 'tenant' | 'owner', phone: string): Promise<boolean> {
    const normalized = phone.trim().replace(/\D/g, '');
    const normRole = role.toUpperCase();
    try {
      const res = await authApi.checkUser({ phone: normalized, role: normRole });
      const data = res?.data?.data;
      if (data) {
        if (normRole === 'OWNER' && data.isOwnerRegistered !== undefined) {
          return Boolean(data.isOwnerRegistered);
        }
        if (normRole === 'TENANT' && data.isTenantRegistered !== undefined) {
          return Boolean(data.isTenantRegistered);
        }
        if (data.isRegistered !== undefined) {
          return Boolean(data.isRegistered);
        }
      }
    } catch {
      // Fallback to local
    }
    const users = await this.getStoredUsers(role);
    return users.some((u) => u.phone === normalized);
  }

  public async getUser(role: 'tenant' | 'owner', phone: string): Promise<UserProfile | null> {
    const users = await this.getStoredUsers(role);
    const normalized = phone.trim().replace(/\D/g, '');
    const found = users.find((u) => u.phone === normalized);
    if (found) return found;
    return {
      phone: normalized,
      fullName: role === 'owner' ? 'Registered Owner' : 'Registered Tenant',
      role,
      registeredAt: new Date().toISOString(),
    };
  }

  public async requestOtp(phone: string): Promise<{ success: boolean; message?: string; demoOtp?: string }> {
    const normalized = phone.trim().replace(/\D/g, '');
    if (normalized.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number');
    }
    try {
      const response = await authApi.sendOtp({ phone: normalized, mobile: normalized, purpose: 'LOGIN' });
      const rawDemoOtp = response?.data?.data?.demoOtp ?? response?.data?.demoOtp;
      const demoOtp = typeof rawDemoOtp === 'string' && rawDemoOtp.trim() ? rawDemoOtp.trim() : undefined;
      if (demoOtp) {
        demoOtpNotifier.show(demoOtp);
      } else {
        demoOtpNotifier.clear();
      }
      return { success: true, message: 'OTP sent via SMS', demoOtp };
    } catch (err: any) {
      console.warn('[mockAuthService] requestOtp error:', err?.message || err);
      let msg = 'Failed to send OTP SMS';
      if (err?.response?.data?.error?.message) {
        msg = err.response.data.error.message;
      } else if (err?.response?.data?.message) {
        msg = err.response.data.message;
      } else if (err?.code === 'ECONNABORTED' || err?.message?.toLowerCase().includes('timeout')) {
        msg = 'Connection timed out. Please verify backend server is reachable.';
      } else if (err?.message === 'Network Error' || !err?.response) {
        msg = `Network connection failed (${API_BASE_URL}). Please verify backend server is running and accessible.`;
      } else if (err?.message) {
        msg = err.message;
      }
      throw new Error(msg);
    }
  }

  public async verifyOtp(
    phone: string,
    enteredOtp: string,
    role?: 'owner' | 'tenant'
  ): Promise<{
    success: boolean;
    error?: string;
    user?: any;
    isRegistered?: boolean;
    isOwnerRegistered?: boolean;
    isTenantRegistered?: boolean;
    accessToken?: string;
  }> {
    const trimmed = enteredOtp.trim();
    if (trimmed.length !== 4) {
      return { success: false, error: 'Please enter the complete 4-digit OTP' };
    }
    const cleanPhone = phone.trim().replace(/\D/g, '');
    const reqRole = role ? role.toUpperCase() : undefined;
    try {
      const res = await authApi.verifyOtp({
        phone: cleanPhone,
        mobile: cleanPhone,
        otp: trimmed,
        purpose: 'LOGIN',
        role: reqRole,
      });
      const data = res?.data?.data;
      const isOwnerRegistered = Boolean(data?.isOwnerRegistered);
      const isTenantRegistered = Boolean(data?.isTenantRegistered);
      const isRegistered =
        reqRole === 'OWNER'
          ? (data?.isOwnerRegistered ?? (data?.role === 'OWNER' && Boolean(data?.user)))
          : reqRole === 'TENANT'
          ? (data?.isTenantRegistered ?? (data?.role === 'TENANT' && Boolean(data?.user)))
          : Boolean(data?.user && data?.isRegistered !== false);

      // Store tokens ONLY in expo-secure-store with role scoping
      const tokenRoleRaw = String(role || data?.role || data?.user?.role || '').toUpperCase();
      const resolvedTokenRole =
        tokenRoleRaw === 'OWNER' || tokenRoleRaw === 'TENANT' ? tokenRoleRaw : undefined;
      if (data?.accessToken && isRegistered) {
        await tokenStorage.setTokens(
          data.accessToken,
          data.refreshToken,
          resolvedTokenRole,
          cleanPhone
        );
      }

      if (isRegistered && data?.user) {
        const userRole = (role || data.user.role || '').toLowerCase();
        const resolvedRole: 'owner' | 'tenant' = userRole === 'owner' ? 'owner' : 'tenant';
        const backendName = data.user.fullName || data.user.name || '';
        const localUser = !backendName ? await this.getUser(resolvedRole, cleanPhone) : null;
        const localName =
          localUser?.fullName &&
          localUser.fullName !== 'Registered Owner' &&
          localUser.fullName !== 'Registered Tenant'
            ? localUser.fullName
            : '';
        const resolvedName =
          backendName ||
          localName ||
          (resolvedRole === 'owner' ? 'Registered Owner' : 'Registered Tenant');

        const profile: UserProfile = {
          phone: cleanPhone,
          fullName: resolvedName,
          role: resolvedRole,
          registeredAt: new Date().toISOString(),
        };
        await this.saveSession(profile, resolvedRole);
        if (resolvedRole === 'tenant' && (backendName || localName)) {
          await AsyncStorage.setItem('tenantName', backendName || localName);
        }
      }

      demoOtpNotifier.clear();

      return {
        success: true,
        user: data?.user ? { ...data.user, phone: data.user.phone || cleanPhone } : undefined,
        isRegistered: Boolean(isRegistered),
        isOwnerRegistered,
        isTenantRegistered,
        accessToken: data?.accessToken,
      };
    } catch (e: any) {
      console.warn('[mockAuthService] verifyOtp error:', e?.message || e);
      let msg = 'Invalid or expired OTP. Please check the code sent to your mobile.';
      if (e?.response?.data?.error?.message) {
        msg = e.response.data.error.message;
      } else if (e?.response?.data?.message) {
        msg = e.response.data.message;
      } else if (e?.code === 'ECONNABORTED' || e?.message?.toLowerCase().includes('timeout')) {
        msg = 'Connection timed out during verification.';
      } else if (e?.message === 'Network Error' || !e?.response) {
        msg = `Network connection failed (${API_BASE_URL}). Please verify backend server is running and accessible.`;
      } else if (e?.message) {
        msg = e.message;
      }
      return { success: false, error: msg };
    }
  }

  public async registerTenant(
    phone: string,
    fullName: string
  ): Promise<{ success: boolean; user: UserProfile }> {
    const normalizedPhone = phone.trim().replace(/\D/g, '');
    const cleanName = fullName.trim();

    if (normalizedPhone.length !== 10) {
      throw new Error('Invalid phone number. Must be 10 digits.');
    }
    if (cleanName.length < 2) {
      throw new Error('Please enter your full name (at least 2 characters).');
    }

    // Call backend API to store Tenant directly in database
    try {
      const regRes = await authApi.register({
        fullName: cleanName,
        name: cleanName,
        phone: normalizedPhone,
        mobile: normalizedPhone,
        role: 'TENANT',
        is_mobile_verified: true,
      });
      const regData = regRes?.data?.data;
      if (regData?.accessToken) {
        await tokenStorage.setTokens(regData.accessToken, regData.refreshToken, 'TENANT', normalizedPhone);
      }
    } catch (err: any) {
      console.warn('Backend registerTenant error:', err?.response?.data || err?.message);
    }

    const tenants = await this.getStoredUsers('tenant');
    const existingIndex = tenants.findIndex((t) => t.phone === normalizedPhone);

    const newUser: UserProfile = {
      phone: normalizedPhone,
      fullName: cleanName,
      role: 'tenant',
      registeredAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      tenants[existingIndex] = newUser;
    } else {
      tenants.push(newUser);
    }

    await AsyncStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(tenants));
    // Keep mobile number and name in AsyncStorage
    await AsyncStorage.setItem('tenantPhone', normalizedPhone);
    await AsyncStorage.setItem('tenantName', cleanName);

    // Save session (without tokens)
    await this.saveSession(newUser, 'tenant');

    return { success: true, user: newUser };
  }

  public async registerOwner(
    phone: string,
    fullName: string = 'Registered Owner'
  ): Promise<{ success: boolean; user: UserProfile }> {
    const normalizedPhone = phone.trim().replace(/\D/g, '');
    const cleanName = fullName.trim() || 'Registered Owner';

    // Call backend API to store Owner directly in database
    try {
      const regRes = await authApi.register({
        fullName: cleanName,
        name: cleanName,
        ownerName: cleanName,
        phone: normalizedPhone,
        mobile: normalizedPhone,
        role: 'OWNER',
        is_mobile_verified: true,
      });
      const regData = regRes?.data?.data;
      if (regData?.accessToken) {
        await tokenStorage.setTokens(regData.accessToken, regData.refreshToken, 'OWNER', normalizedPhone);
      }
    } catch (err: any) {
      console.warn('Backend registerOwner error:', err?.response?.data || err?.message);
    }

    const owners = await this.getStoredUsers('owner');
    const newUser: UserProfile = {
      phone: normalizedPhone,
      fullName: cleanName,
      role: 'owner',
      registeredAt: new Date().toISOString(),
    };

    const existingIndex = owners.findIndex((o) => o.phone === normalizedPhone);
    if (existingIndex >= 0) {
      owners[existingIndex] = newUser;
    } else {
      owners.push(newUser);
    }

    await AsyncStorage.setItem(STORAGE_KEYS.OWNERS, JSON.stringify(owners));
    // Keep mobile number in AsyncStorage
    await AsyncStorage.setItem('ownerPhone', normalizedPhone);
    await this.saveSession(newUser, 'owner');

    return { success: true, user: newUser };
  }

  public async saveSession(user: UserProfile, role?: 'owner' | 'tenant'): Promise<void> {
    const rawUser = user as UserProfile & { mobile?: string; name?: string };
    const resolvedRole: 'owner' | 'tenant' =
      (role || rawUser.role || '').toLowerCase() === 'owner' ? 'owner' : 'tenant';
    const rawPhone = String(rawUser.phone ?? rawUser.mobile ?? '').trim();
    const digitsPhone = rawPhone.replace(/\D/g, '');
    const safePhone = digitsPhone.length >= 10 ? digitsPhone.slice(-10) : digitsPhone || rawPhone;
    const safeName =
      rawUser.fullName ||
      rawUser.name ||
      (resolvedRole === 'owner' ? 'Registered Owner' : 'Registered Tenant');
    const normalizedUser: UserProfile = {
      ...user,
      phone: safePhone,
      fullName: safeName,
      role: resolvedRole,
      registeredAt: user.registeredAt || new Date().toISOString(),
    };
    const session: AuthSession = {
      user: normalizedUser,
    };
    if (resolvedRole === 'owner') {
      await safeSetItem(STORAGE_KEYS.OWNER_SESSION, JSON.stringify(session));
      if (safePhone) {
        await safeSetItem('ownerPhone', safePhone);
        await safeSetItem('userPhone', safePhone);
      }
      await safeSetItem('ownerName', safeName);
      await safeSetItem('@owner_user', JSON.stringify(normalizedUser));
    } else {
      await safeSetItem(STORAGE_KEYS.TENANT_SESSION, JSON.stringify(session));
      if (safePhone) {
        await safeSetItem('tenantPhone', safePhone);
        await safeSetItem('userPhone', safePhone);
      }
      await safeSetItem('tenantName', safeName);
    }
    await safeSetItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    await markAuthenticatedOnboardingState(resolvedRole);
  }

  public async getSession(role?: 'owner' | 'tenant'): Promise<AuthSession | null> {
    try {
      const key = role === 'owner' ? STORAGE_KEYS.OWNER_SESSION : role === 'tenant' ? STORAGE_KEYS.TENANT_SESSION : STORAGE_KEYS.SESSION;
      const data = await AsyncStorage.getItem(key);
      if (data) return JSON.parse(data);
      if (!role) {
        const fallback = await AsyncStorage.getItem(STORAGE_KEYS.SESSION);
        return fallback ? JSON.parse(fallback) : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  public async logout(role?: 'owner' | 'tenant'): Promise<void> {
    if (role === 'owner') {
      await tokenStorage.clearTokens('OWNER');
      await AsyncStorage.removeItem(STORAGE_KEYS.OWNER_SESSION);
      await AsyncStorage.removeItem('@owner_user');
    } else if (role === 'tenant') {
      await tokenStorage.clearTokens('TENANT');
      await AsyncStorage.removeItem(STORAGE_KEYS.TENANT_SESSION);
    } else {
      await tokenStorage.clearTokens();
      await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
      await AsyncStorage.removeItem(STORAGE_KEYS.OWNER_SESSION);
      await AsyncStorage.removeItem(STORAGE_KEYS.TENANT_SESSION);
      await AsyncStorage.removeItem('@owner_user');
    }
  }

  public async clearAllData(): Promise<void> {
    await tokenStorage.clearTokens();
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.TENANTS,
      STORAGE_KEYS.OWNERS,
      STORAGE_KEYS.SESSION,
    ]);
  }
}

export const mockAuthService = new MockAuthService();
