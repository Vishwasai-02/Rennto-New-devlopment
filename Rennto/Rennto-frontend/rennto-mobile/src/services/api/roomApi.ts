import { apiClient } from './apiClient';

export interface RoomPayload {
  floorId?: string;
  floorName?: string;
  number?: string;
  roomNumber?: string;
  sharing?: string;
  sharingType?: string;
  bedCount?: number;
  acType?: 'AC' | 'Non AC';
  isAc?: boolean;
  rent?: number;
  price?: number;
}

export interface BatchRoomPayload {
  action?: 'update' | 'delete' | 'create';
  roomIds?: string[];
  selectedRoomIds?: string[];
  bedCount?: number;
  sharing?: string;
  acType?: 'AC' | 'Non AC';
  isAc?: boolean;
  rent?: number;
  floorId?: string;
  rooms?: RoomPayload[];
}

export const roomApi = {
  list: (propertyId: string, params?: Record<string, unknown>) =>
    apiClient.get(`/properties/${propertyId}/rooms/`, { params }),

  create: (propertyId: string, payload: RoomPayload) =>
    apiClient.post(`/properties/${propertyId}/rooms/`, payload),

  get: (propertyId: string, roomId: string) =>
    apiClient.get(`/properties/${propertyId}/rooms/${roomId}/`),

  update: (propertyId: string, roomId: string, payload: RoomPayload) =>
    apiClient.patch(`/properties/${propertyId}/rooms/${roomId}/`, payload),

  delete: (propertyId: string, roomId: string) =>
    apiClient.delete(`/properties/${propertyId}/rooms/${roomId}/`),

  batch: (propertyId: string, payload: BatchRoomPayload) =>
    apiClient.post(`/properties/${propertyId}/rooms/batch/`, payload),
};

