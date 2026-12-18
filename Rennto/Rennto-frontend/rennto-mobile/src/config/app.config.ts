/**
 * ============================================================================
 * SINGLE SOURCE OF TRUTH FOR APP & BACKEND CONFIGURATION
 * ============================================================================
 * Automatically supports both local Wi-Fi development and production deployment.
 */
export const IP_ADDRESS = '192.168.88.36';
export const PRODUCTION_URL = 'https://rennto-platform.onrender.com';
export const LOCAL_DEV_URL = `http://${IP_ADDRESS}:8000`;

const ENV_API_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
// Default to production URL; opt into local dev backend explicitly via EXPO_PUBLIC_USE_LOCAL_BACKEND=true
// const USE_LOCAL_BACKEND = process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true';
const USE_LOCAL_BACKEND = true;

export const BACKEND_URL = ENV_API_URL
  ? ENV_API_URL.replace(/\/api\/v\d+$/i, '')
  : USE_LOCAL_BACKEND
    ? LOCAL_DEV_URL
    : PRODUCTION_URL;

export const API_BASE_URL = ENV_API_URL
  ? /\/api\/v\d+$/i.test(ENV_API_URL)
    ? ENV_API_URL
    : `${BACKEND_URL}/api/v1`
  : `${BACKEND_URL}/api/v1`;


export const AppConfig = {
  appName: 'Rennto',
  apiVersion: 'v1',
  supportEmail: 'support@rennto.app',
  supportPhone: (process.env.EXPO_PUBLIC_SUPPORT_PHONE || '').trim(),
  currency: 'INR',
  currencySymbol: '₹',
  ipAddress: IP_ADDRESS,
  backendUrl: BACKEND_URL,
  apiBaseUrl: API_BASE_URL,
  isProduction: !USE_LOCAL_BACKEND,
};

export default AppConfig;
