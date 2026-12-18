import { apiClient } from './apiClient';

export interface CreateTenantIssuePayload {
  propertyId?: string;
  title: string;
  description?: string;
  category?: string;
  severity?: 'High' | 'Medium' | 'Low';
  roomNo?: string;
  floorNo?: string;
  bedNo?: string;
  imageUri?: string;
}

export interface UpdateOwnerIssuePayload {
  status?: 'Pending' | 'In Progress' | 'Completed';
  ownerNote?: string;
  isRead?: boolean;
}

export const issueApi = {
  // Tenant endpoints
  getTenantIssues: async (status?: string, pagination?: { page?: number; size?: number }) => {
    const params: Record<string, unknown> = { ...(pagination || {}) };
    if (status) params.status = status;
    return apiClient.get('/tenants/issues/', { params: Object.keys(params).length ? params : undefined });
  },

  createTenantIssue: async (payload: CreateTenantIssuePayload) => {
    return apiClient.post('/tenants/issues/', payload, { timeout: 30000 });
  },

  deleteTenantIssue: async (issueId: string) => {
    return apiClient.delete(`/tenants/issues/${issueId}/`);
  },

  reopenTenantIssue: async (issueId: string) => {
    return apiClient.post(`/tenants/issues/${issueId}/reopen/`);
  },

  // Owner endpoints
  getOwnerIssues: async (params?: { status?: string; propertyId?: string; propertyCode?: string; page?: number; size?: number }) => {
    return apiClient.get('/owners/issues/', { params });
  },

  updateOwnerIssueStatus: async (issueId: string, payload: UpdateOwnerIssuePayload) => {
    return apiClient.patch(`/owners/issues/${issueId}/status/`, payload);
  },

  markOwnerIssuesRead: async (issueId?: string) => {
    return apiClient.post('/owners/issues/mark-read/', issueId ? { issueId } : {});
  },
};
