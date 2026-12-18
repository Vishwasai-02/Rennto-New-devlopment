/**
 * Unified API Client for Rennto Platform.
 * Single Axios instance with JWT interceptor, refresh token rotation,
 * and spec-compliant error unwrapping.
 */
import axios from 'axios';

// Detect environment variable across Vite and Expo React Native
const getBaseUrl = () => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  return 'http://localhost:8000/api/v1';
};

export const API_BASE_URL = getBaseUrl();

// Token storage abstraction (works in Web localStorage and mockable for Mobile)
export const tokenStorage = {
  getAccessToken: () => {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    } catch {
      return null;
    }
  },
  getRefreshToken: () => {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;
    } catch {
      return null;
    }
  },
  setTokens: (access, refresh) => {
    try {
      if (typeof window !== 'undefined') {
        if (access) localStorage.setItem('access_token', access);
        if (refresh) localStorage.setItem('refresh_token', refresh);
      }
    } catch (e) {
      console.warn('Storage set error:', e);
    }
  },
  clearTokens: () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
      }
    } catch (e) {
      console.warn('Storage clear error:', e);
    }
  },
};

// Create main Axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request Interceptor: Attach JWT Bearer Token and Request ID
apiClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Generate correlation ID if not set
    if (!config.headers['X-Request-ID']) {
      config.headers['X-Request-ID'] = `req_${Math.random().toString(36).substring(2, 12)}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Token Rotation on 401 & Standard Error Formatting
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => {
    // Return the response payload directly
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Token Expiration with Automatic Refresh Token Rotation
    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken || originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/token/refresh')) {
        tokenStorage.clearTokens();
        return Promise.reject(formatApiError(error));
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(`${API_BASE_URL}/auth/token/refresh`, {
          refresh: refreshToken,
        });

        const { accessToken, refreshToken: newRefresh } = refreshResponse.data?.data || {};
        tokenStorage.setTokens(accessToken, newRefresh);
        apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        processQueue(null, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        tokenStorage.clearTokens();
        return Promise.reject(formatApiError(refreshErr));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(formatApiError(error));
  }
);

/**
 * Format error response according to standard Rennto schema:
 * { success: false, error: { code, message, details }, meta: { requestId } }
 */
export const formatApiError = (error) => {
  if (error.response?.data?.error) {
    return {
      success: false,
      error: error.response.data.error,
      meta: error.response.data.meta || {},
      status: error.response.status,
    };
  }
  return {
    success: false,
    error: {
      code: 'NETWORK_ERROR',
      message: error.message || 'Network request failed. Please check your connection.',
      details: [],
    },
    meta: {},
    status: error.response?.status || 0,
  };
};

/**
 * Centralized Endpoints Dictionary - No hardcoded URLs anywhere in views
 */
export const ENDPOINTS = {
  // Core
  CORE: {
    HEALTH: '/health',
  },
  // Auth
  AUTH: {
    REGISTER: '/auth/register',
    SEND_OTP: '/auth/otp/send',
    VERIFY_OTP: '/auth/otp/verify',
    LOGIN: '/auth/login',
    TOKEN_REFRESH: '/auth/token/refresh',
    LOGOUT: '/auth/logout',
  },
  // Users
  USERS: {
    ME: '/users/me',
    SESSIONS: '/users/me/sessions',
    SESSION_DETAIL: (sessionId) => `/users/me/sessions/${sessionId}`,
  },
  // Owner Profile & Properties
  OWNERS: {
    ME: '/owners/me',
    PROPERTIES: '/owners/me/properties',
  },
  // Tenant Profile
  TENANTS: {
    ME: '/tenants/me',
  },
  // Property Aggregate (Owner only)
  PROPERTIES: {
    LIST_CREATE: '/properties',
    DETAIL: (propertyId) => `/properties/${propertyId}`,
  },
};

/**
 * Convenience API services
 */
export const authService = {
  register: (payload, idempotencyKey = null) => {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
    return apiClient.post(ENDPOINTS.AUTH.REGISTER, payload, { headers });
  },
  sendOtp: (mobile, purpose = 'REGISTRATION') =>
    apiClient.post(ENDPOINTS.AUTH.SEND_OTP, { mobile, purpose }),
  verifyOtp: (mobile, otp, purpose = 'REGISTRATION') =>
    apiClient.post(ENDPOINTS.AUTH.VERIFY_OTP, { mobile, otp, purpose }),
  login: (mobile, password) =>
    apiClient.post(ENDPOINTS.AUTH.LOGIN, { mobile, password }),
  refreshToken: (refresh) =>
    apiClient.post(ENDPOINTS.AUTH.TOKEN_REFRESH, { refresh }),
  logout: (refresh) =>
    apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refresh }),
};

export const userService = {
  getProfile: () => apiClient.get(ENDPOINTS.USERS.ME),
  updateProfile: (data) => apiClient.patch(ENDPOINTS.USERS.ME, data),
  deleteAccount: () => apiClient.delete(ENDPOINTS.USERS.ME),
  getSessions: () => apiClient.get(ENDPOINTS.USERS.SESSIONS),
  terminateSession: (sessionId) => apiClient.delete(ENDPOINTS.USERS.SESSION_DETAIL(sessionId)),
};

export const ownerService = {
  getProfile: () => apiClient.get(ENDPOINTS.OWNERS.ME),
  updateProfile: (data) => apiClient.patch(ENDPOINTS.OWNERS.ME, data),
  getProperties: (params = {}) => apiClient.get(ENDPOINTS.OWNERS.PROPERTIES, { params }),
};

export const tenantService = {
  getProfile: () => apiClient.get(ENDPOINTS.TENANTS.ME),
  updateProfile: (data) => apiClient.patch(ENDPOINTS.TENANTS.ME, data),
};

export const propertyService = {
  createProperty: (payload, idempotencyKey = null) => {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
    return apiClient.post(ENDPOINTS.PROPERTIES.LIST_CREATE, payload, { headers });
  },
  getProperty: (propertyId) => apiClient.get(ENDPOINTS.PROPERTIES.DETAIL(propertyId)),
  updateProperty: (propertyId, payload) =>
    apiClient.patch(ENDPOINTS.PROPERTIES.DETAIL(propertyId), payload),
  deleteProperty: (propertyId) => apiClient.delete(ENDPOINTS.PROPERTIES.DETAIL(propertyId)),
};

export const coreService = {
  getHealth: () => apiClient.get(ENDPOINTS.CORE.HEALTH),
};

export default apiClient;
