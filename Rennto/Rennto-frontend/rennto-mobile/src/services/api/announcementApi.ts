import { apiClient } from './apiClient';

export interface AnnouncementDto {
  id: string;
  title: string;
  message: string;
  category: string;
  targetAudience: string;
  recipientCount: number;
  propertyId?: string;
  propertyName: string;
  ownerName?: string;
  createdAt: string;
}

export interface CreateAnnouncementPayload {
  title: string;
  message: string;
  category: string;
  targetAudience: string;
  recipientCount: number;
  propertyId?: string;
}

export const announcementApi = {
  getOwnerAnnouncements: (propertyId?: string, pagination?: { page?: number; size?: number }) => {
    const params: Record<string, unknown> = { ...(pagination || {}) };
    if (propertyId) params.propertyId = propertyId;
    return apiClient.get<{ success: boolean; data: AnnouncementDto[] }>('/owners/announcements/', {
      params: Object.keys(params).length ? params : undefined,
    });
  },

  createOwnerAnnouncement: (payload: CreateAnnouncementPayload) =>
    apiClient.post<{ success: boolean; data: AnnouncementDto }>('/owners/announcements/', payload),

  deleteOwnerAnnouncement: (id: string) =>
    apiClient.delete<{ success: boolean; data: { deleted: boolean; id: string } }>(
      `/owners/announcements/${id}/`
    ),

  getTenantAnnouncements: (params?: { page?: number; size?: number }) =>
    apiClient.get<{ success: boolean; data: AnnouncementDto[] }>('/tenants/me/announcements/', { params }),
};
