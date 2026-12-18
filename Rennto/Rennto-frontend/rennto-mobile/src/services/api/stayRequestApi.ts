import { apiClient } from './apiClient';

export type StayRequestType = 'Room Change' | 'Vacate Notice';
export type StayRequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Pending Approval';

export interface StayRequestPayload {
  id: string;
  propertyId?: string;
  propertyName?: string;
  type: StayRequestType;
  requestType?: StayRequestType;
  target: string;
  reason: string;
  effectiveDate: string;
  effectiveTime?: string;
  vacatedDate?: string;
  vacatedTime?: string;
  status: StayRequestStatus;
  dateSubmitted: string;
  currentFloor?: string;
  currentRoom?: string;
  currentBed?: string;
  currentSharing?: string;
  requestedFloor?: string;
  requestedRoom?: string;
  requestedBed?: string;
  preferredSharing?: string;
  roomAcType?: 'AC' | 'Non-AC' | string;
  requestedRent?: number | null;
  adminNote?: string;
}

export interface CreateStayRequestInput {
  propertyId?: string;
  requestType: StayRequestType;
  requestedFloor?: string;
  requestedRoom?: string;
  requestedBed?: string;
  preferredSharing?: string;
  roomAcType?: string;
  requestedRent?: number;
  effectiveDate?: string;
  effectiveTime?: string;
  vacatedTime?: string;
  reason: string;
  currentFloor?: string;
  currentRoom?: string;
  currentBed?: string;
  currentSharing?: string;
}

export const stayRequestApi = {
  getTenantStayRequests: (params?: { page?: number; size?: number }) =>
    apiClient.get('/tenants/stay-requests/', { params }),

  createTenantStayRequest: (payload: CreateStayRequestInput) =>
    apiClient.post('/tenants/stay-requests/', payload),

  deleteTenantStayRequest: (requestId: string) =>
    apiClient.delete(`/tenants/stay-requests/${requestId}/`),

  getOwnerStayRequests: (params?: { page?: number; size?: number; property_code?: string; propertyCode?: string; property_id?: string; propertyId?: string }) =>
    apiClient.get('/owners/stay-requests/', { params }),

  updateOwnerStayRequestStatus: (
    requestId: string,
    status: 'Pending' | 'Approved' | 'Rejected',
    adminNote?: string,
    extra?: {
      effectiveDate?: string;
      effectiveTime?: string;
      vacatedDate?: string;
      vacatedTime?: string;
    }
  ) =>
    apiClient.patch(`/owners/stay-requests/${requestId}/status/`, {
      status,
      adminNote: adminNote || '',
      ...(extra || {}),
    }),
};

export function isVacateDateReached(effectiveDate?: string | null): boolean {
  const raw = String(effectiveDate || '').trim();
  if (!raw) return true;
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}` <= todayStr;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return true;
  const targetStr = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  return targetStr <= todayStr;
}

export function doesApprovedVacateMatchStay(
  vacateReq: any,
  stay: { propertyId?: any; propertyName?: any; createdAt?: any; createdAtIso?: any; updatedAt?: any },
  options?: { ignoreEffectiveDate?: boolean }
): boolean {
  if (!vacateReq) return false;
  const status = String(vacateReq.status || '').toLowerCase();
  const reqType = String(vacateReq.requestType || vacateReq.type || '').toLowerCase();
  if (status !== 'approved' && status !== 'accepted') return false;
  if (!reqType.includes('vacate')) return false;
  if (!options?.ignoreEffectiveDate && !isVacateDateReached(vacateReq.effectiveDate)) {
    return false;
  }

  // Ignore historical vacate notices created before a new booking/joining request
  const rawStayCreated = String(stay.createdAtIso || stay.createdAt || stay.updatedAt || '').trim();
  const stayCreatedMs =
    rawStayCreated.toLowerCase() === 'just now'
      ? Date.now()
      : Date.parse(rawStayCreated);
  const vacateCreatedMs = Date.parse(
    String(vacateReq.createdAtIso || vacateReq.createdAt || '')
  );
  if (
    !Number.isNaN(stayCreatedMs) &&
    !Number.isNaN(vacateCreatedMs) &&
    stayCreatedMs > vacateCreatedMs
  ) {
    return false;
  }

  const vPropId = vacateReq.propertyId ? String(vacateReq.propertyId) : '';
  const sPropId = stay.propertyId ? String(stay.propertyId) : '';
  if (vPropId && sPropId && vPropId !== sPropId) return false;

  if (!vPropId || !sPropId) {
    const vName = String(vacateReq.propertyName || '').trim().toLowerCase();
    const sName = String(stay.propertyName || '').trim().toLowerCase();
    if (vName && sName && vName !== sName) return false;
  }

  return true;
}
