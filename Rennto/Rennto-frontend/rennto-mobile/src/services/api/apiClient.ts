/**
 * Single Unified API Client & Configuration for Rennto Mobile.
 * Automatically resolves backend host IP via Expo without hardcoded IPs.
 * Uses expo-secure-store for JWT tokens with automatic 401 refresh & auto-logout.
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tokenStorage } from '../storage/tokenStorage';
import { API_BASE_URL } from '../../config/app.config';
import {
  expireSessionAndNotify,
  refreshAuthTokens,
  SessionRole,
} from '../auth/sessionManager';

export { API_BASE_URL };

const normalizePhoneDigits = (phone?: string | null): string =>
  String(phone || '').replace(/\D/g, '').slice(-10);

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _authRole?: SessionRole | null;
  _authPhone?: string;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export function clearGlobalAuthHeader(): void {
  if (apiClient.defaults.headers?.common) {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

// Request interceptor to attach JWT token from expo-secure-store and Request ID
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const reqConfig = config as RetriableRequestConfig;
    const url = reqConfig.url || '';
    const isPublicAuth =
      url.includes('/auth/otp/') ||
      url.includes('/auth/send-otp') ||
      url.includes('/auth/verify-otp') ||
      url.includes('/auth/request-otp') ||
      url.includes('/auth/register') ||
      url.includes('/auth/login') ||
      url.includes('/auth/check') ||
      url.includes('/auth/token/refresh');

    if (!isPublicAuth) {
      try {
        const activeRole = await tokenStorage.getActiveRole();
        reqConfig._authRole = activeRole;
        if (activeRole === 'OWNER') {
          reqConfig._authPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
        }
        const token = await tokenStorage.getAccessToken(activeRole ?? undefined);
        if (token) {
          reqConfig.headers.Authorization = `Bearer ${token}`;
        } else {
          delete reqConfig.headers.Authorization;
        }
      } catch {
        // Continue without token
      }
    }

    if (!reqConfig.headers['X-Request-ID']) {
      reqConfig.headers['X-Request-ID'] = `req_${Math.random().toString(36).substring(2, 12)}`;
    }
    return reqConfig;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: automatically refresh on 401 using shared single-flight mutex
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (!originalRequest || !error.response) {
      return Promise.reject(error);
    }

    const status = error.response.status;
    const url = originalRequest.url || '';

    // Ignore 401 on public endpoints (login, otp, register, refresh)
    const isPublicEndpoint =
      url.includes('/auth/token/refresh') ||
      url.includes('/auth/login') ||
      url.includes('/auth/otp/') ||
      url.includes('/auth/verify-otp') ||
      url.includes('/auth/register');

    if (status === 401) {
      if (isPublicEndpoint) {
        return Promise.reject(error);
      }

      const requestRole = originalRequest._authRole ?? (await tokenStorage.getActiveRole());
      const requestPhone = originalRequest._authPhone || '';

      // If the user switched accounts while this request was in flight, never touch the new session.
      if (requestRole === 'OWNER' && requestPhone) {
        const currentRole = await tokenStorage.getActiveRole();
        const currentPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
        if (currentRole !== 'OWNER' || (currentPhone && currentPhone !== requestPhone)) {
          return Promise.reject(error);
        }
      }

      if (originalRequest._retry) {
        await expireSessionAndNotify(requestRole);
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      const refreshResult = await refreshAuthTokens({
        role: requestRole ?? undefined,
        phone: requestRole === 'OWNER' && requestPhone ? requestPhone : undefined,
        timeoutMs: 10000,
      });

      // Re-check active account after async refresh to avoid cross-account header leaks or logout
      if (requestRole === 'OWNER' && requestPhone) {
        const currentRole = await tokenStorage.getActiveRole();
        const currentPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
        if (currentRole !== 'OWNER' || (currentPhone && currentPhone !== requestPhone)) {
          return Promise.reject(error);
        }
      }

      if (refreshResult.status === 'ok') {
        clearGlobalAuthHeader();
        originalRequest.headers.Authorization = `Bearer ${refreshResult.accessToken}`;
        return apiClient(originalRequest);
      }

      if (refreshResult.status === 'expired') {
        await expireSessionAndNotify(refreshResult.role ?? requestRole);
      }
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export const ENDPOINTS = {
  CORE: { HEALTH: '/health' },
  AUTH: {
    REGISTER: '/auth/register/',
    SEND_OTP: '/auth/otp/send/',
    VERIFY_OTP: '/auth/verify-otp/',
    LOGIN: '/auth/login/',
    CHECK_USER: '/auth/check/',
    TOKEN_REFRESH: '/auth/token/refresh/',
    LOGOUT: '/auth/logout/',
  },
  USERS: {
    ME: '/users/me/',
    SESSIONS: '/users/me/sessions/',
  },
  PROPERTIES: {
    LIST_CREATE: '/properties/',
    DETAIL: (id: string) => `/properties/${id}/`,
  },
};

export default apiClient;
