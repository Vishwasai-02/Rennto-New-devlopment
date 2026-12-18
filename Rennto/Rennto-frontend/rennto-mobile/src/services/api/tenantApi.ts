import { apiClient } from './apiClient';

export interface TenantProfileData {
  id: string;
  mobileNumber: string;
  phone?: string;
  fullName: string;
  name?: string;
  emergencyContact?: string;
  profileImage?: string;
  gender?: string;
  permanentAddress?: string;
  occupation?: string;
  aadhaarNumber?: string;
  currentPropertyName?: string;
  currentRoom?: string;
  currentBed?: string;
  status: string;
  isVerified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const tenantApi = {
  getProfile: () => apiClient.get<{ success: boolean; data: TenantProfileData }>('/tenants/me/'),
  updateProfile: (payload: Partial<TenantProfileData>) =>
    apiClient.patch<{ success: boolean; data: TenantProfileData }>('/tenants/me/', payload),
};

