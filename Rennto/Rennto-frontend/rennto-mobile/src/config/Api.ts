import AsyncStorage from '@react-native-async-storage/async-storage';
import { tokenStorage } from '../services/storage/tokenStorage';
import { expireSessionAndNotify, refreshAuthTokens } from '../services/auth/sessionManager';
import { BACKEND_URL } from './app.config';

export const BASE_URL = BACKEND_URL;

const normalizePhoneDigits = (phone?: string | null): string =>
  String(phone || '').replace(/\D/g, '').slice(-10);

export const fetchWithAuth = async (
  url: string,
  options: RequestInit = {},
  timeoutMs = 5000
): Promise<Response> => {
  const requestRole = await tokenStorage.getActiveRole();
  const requestPhone =
    requestRole === 'OWNER'
      ? normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'))
      : '';
  const token = await tokenStorage.getAccessToken(requestRole ?? undefined);

  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...options, headers, signal: controller.signal });
    clearTimeout(timeoutId);

    // If 401 Unauthorized, attempt single-flight refresh scoped to the originating account
    if (res.status === 401 && !url.includes('/auth/')) {
      if (requestRole === 'OWNER' && requestPhone) {
        const currentRole = await tokenStorage.getActiveRole();
        const currentPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
        if (currentRole !== 'OWNER' || (currentPhone && currentPhone !== requestPhone)) {
          return res;
        }
      }

      const refreshRes = await refreshAuthTokens({
        role: requestRole ?? undefined,
        phone: requestRole === 'OWNER' && requestPhone ? requestPhone : undefined,
        timeoutMs: 8000,
      });

      if (requestRole === 'OWNER' && requestPhone) {
        const currentRole = await tokenStorage.getActiveRole();
        const currentPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
        if (currentRole !== 'OWNER' || (currentPhone && currentPhone !== requestPhone)) {
          return res;
        }
      }

      if (refreshRes.status === 'ok') {
        headers.set('Authorization', `Bearer ${refreshRes.accessToken}`);
        const retryController = new AbortController();
        const retryTimeout = setTimeout(() => retryController.abort(), timeoutMs);
        try {
          return await fetch(url, { ...options, headers, signal: retryController.signal });
        } finally {
          clearTimeout(retryTimeout);
        }
      }

      if (refreshRes.status === 'expired') {
        await expireSessionAndNotify(refreshRes.role ?? requestRole);
      }
    }

    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
};

export default BASE_URL;
