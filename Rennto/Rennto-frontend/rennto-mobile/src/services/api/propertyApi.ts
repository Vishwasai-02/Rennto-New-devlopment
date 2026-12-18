import { apiClient } from './apiClient';
import { fetchAllPaginated } from './pagination';

export const propertyApi = {
  list: (params?: Record<string, unknown>) => apiClient.get('/properties/', { params }),
  listAll: (params?: Record<string, unknown>) =>
    fetchAllPaginated((page, size) => apiClient.get('/properties/', { params: { ...(params || {}), page, size } })),
  detail: (id: string) => apiClient.get(`/properties/${id}/`),
  create: (payload: unknown, options?: { idempotencyKey?: string }) =>
    apiClient.post(
      '/properties/',
      payload,
      options?.idempotencyKey
        ? { headers: { 'Idempotency-Key': options.idempotencyKey } }
        : undefined
    ),
};
