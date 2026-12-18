import { apiClient } from './apiClient';
export const authApi = {
  register: (payload: unknown) => apiClient.post('/auth/register/', payload),
  login: (payload: unknown) => apiClient.post('/auth/login/', payload),
  verifyOtp: (payload: unknown) => apiClient.post('/auth/verify-otp/', payload),
  sendOtp: (payload: unknown) => apiClient.post('/auth/otp/send/', payload),
  checkUser: (payload: unknown) => apiClient.post('/auth/check/', payload),
};
