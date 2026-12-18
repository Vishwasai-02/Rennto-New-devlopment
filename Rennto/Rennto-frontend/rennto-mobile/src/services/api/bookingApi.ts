import { apiClient } from './apiClient';
import {
  patchCachedJoiningRequest,
  patchCachedScheduledVisit,
  setCachedMyJoiningRequests,
  setCachedMyScheduledVisits,
  upsertCachedJoiningRequest,
  upsertCachedScheduledVisit,
} from './tenantBookingCache';
import {
  refreshOwnerScheduledVisitsCount,
  setOwnerVisitsFromResponse,
} from './ownerVisitsCountCache';

const extractPayload = (res: any) => res?.data?.data ?? res?.data;

export interface SubmitJoiningRequestPayload {
  propertyId: string;
  checkInDate?: string;
  roomAcType?: string;
  isAc?: boolean;
  sharing?: string;
  monthlyRent?: number;
  category?: 'New Tenant Joining' | 'Existing Tenant' | string;
  floor?: string;
  roomNumber?: string;
  bedNumber?: string;
  aadhaarNumber?: string;
  aadhaarFile?: string;
  aadhaarFrontImage?: string;
  aadhaarBackImage?: string;
  paymentProof?: string;
}

export interface UploadIdProofPayload {
  aadhaarNumber: string;
  aadhaarFrontImage: string;
  aadhaarBackImage: string;
}

export interface ReviewIdProofPayload {
  status: 'Approved' | 'Rejected';
  adminNote?: string;
}

export interface PayMoveInPaymentPayload {
  paymentType: 'Advance' | 'Full';
  paidAmount: number;
  transactionId?: string;
  paymentProofImage?: string;
}

export interface CreateScheduledVisitPayload {
  propertyId?: string;
  propertyName?: string;
  visitDate?: string;
  selectedDay?: string;
  selectedDate?: string;
  timeSlot?: string;
  selectedSlot?: string;
  visitorName?: string;
  name?: string;
  visitorPhone?: string;
  phone?: string;
  sharingPreference?: string;
  selectedSharing?: string;
  acPreference?: string;
  isAcSelected?: boolean;
  notes?: string;
}

export interface ScheduledVisitItem {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyImage?: string;
  propertyAddress?: string;
  ownerId: string;
  ownerName?: string;
  ownerMobile?: string;
  tenantId?: string;
  visitorName: string;
  visitorPhone: string;
  visitDate: string;
  timeSlot: string;
  sharingPreference?: string;
  acPreference?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | string;
  notes?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export const bookingApi = {
  list: () => apiClient.get('/bookings/'),
  apply: (payload: unknown) => apiClient.post('/bookings/applications/', payload),

  // Tenant APIs
  getMyStay: async () => {
    const res = await apiClient.get('/tenants/me/stay/');
    const payload = extractPayload(res);
    if (payload?.hasActiveStay && payload?.stay && typeof payload.stay === 'object') {
      upsertCachedJoiningRequest(payload.stay);
    }
    return res;
  },

  submitJoiningRequest: async (payload: SubmitJoiningRequestPayload) => {
    const res = await apiClient.post('/tenants/joining-requests/', payload);
    const created = extractPayload(res);
    if (created && typeof created === 'object' && !Array.isArray(created)) {
      upsertCachedJoiningRequest(created);
    }
    return res;
  },

  getMyJoiningRequests: async (status?: string) => {
    const res = await apiClient.get('/tenants/joining-requests/', {
      params: status && status !== 'All' ? { status } : undefined,
    });
    if (!status || status === 'All') {
      const list = extractPayload(res);
      if (Array.isArray(list)) {
        setCachedMyJoiningRequests(list);
      }
    }
    return res;
  },

  getMyPaymentHistory: async () => {
    return apiClient.get<{ success: boolean; data: any[] }>('/tenants/me/payments/');
  },

  withdrawJoiningRequest: async (requestId: string) => {
    const res = await apiClient.post(`/tenants/joining-requests/${requestId}/withdraw/`);
    patchCachedJoiningRequest(requestId, { status: 'Withdrawn' });
    return res;
  },

  uploadIdProof: async (requestId: string, payload: UploadIdProofPayload) => {
    const res = await apiClient.post(`/tenants/joining-requests/${requestId}/id-proof/`, payload);
    const updated = extractPayload(res);
    if (updated && typeof updated === 'object' && updated.id) {
      upsertCachedJoiningRequest(updated);
    } else {
      patchCachedJoiningRequest(requestId, { idProofStatus: 'Submitted' });
    }
    return res;
  },

  payMoveInPayment: async (requestId: string, payload: PayMoveInPaymentPayload) => {
    const res = await apiClient.post(`/tenants/joining-requests/${requestId}/pay/`, payload);
    const updated = extractPayload(res);
    if (updated && typeof updated === 'object' && updated.id) {
      upsertCachedJoiningRequest(updated);
    } else {
      patchCachedJoiningRequest(requestId, {
        paymentType: payload.paymentType,
        paymentStatus: payload.paymentType === 'Full' ? 'Fully Paid' : 'Advance Paid',
        paidAmount: String(payload.paidAmount),
      });
    }
    return res;
  },

  // Scheduled Visits (Tenant & Prospect)
  createScheduledVisit: async (payload: CreateScheduledVisitPayload) => {
    const res = await apiClient.post('/tenants/visits/', payload);
    const created = extractPayload(res);
    if (created && typeof created === 'object' && !Array.isArray(created)) {
      upsertCachedScheduledVisit(created);
    }
    return res;
  },

  getMyScheduledVisits: async (status?: string) => {
    const res = await apiClient.get('/tenants/me/visits/', {
      params: status && status !== 'All' ? { status } : undefined,
    });
    if (!status || status === 'All') {
      const list = extractPayload(res);
      if (Array.isArray(list)) {
        setCachedMyScheduledVisits(list);
      }
    }
    return res;
  },

  cancelScheduledVisit: async (visitId: string, reason?: string) => {
    const res = await apiClient.post(`/tenants/visits/${visitId}/cancel/`, { reason });
    patchCachedScheduledVisit(visitId, { status: 'CANCELLED' });
    return res;
  },

  rescheduleScheduledVisit: async (
    visitId: string,
    payload: Partial<CreateScheduledVisitPayload>
  ) => {
    const res = await apiClient.patch(`/tenants/visits/${visitId}/reschedule/`, payload);
    const updated = extractPayload(res);
    if (updated && typeof updated === 'object' && updated.id) {
      upsertCachedScheduledVisit(updated);
    }
    return res;
  },

  // Owner Service Desk APIs
  getOwnerJoiningRequests: (status?: string, propertyCode?: string, propertyId?: string) => {
    const params: Record<string, string> = {};
    if (status && status !== 'All') params.status = status;
    if (propertyCode && propertyCode.startsWith('PRP-')) {
      params.property_code = propertyCode;
    } else if (propertyId) {
      params.property_id = propertyId;
    }
    return apiClient.get('/owners/joining-requests/', {
      params: Object.keys(params).length > 0 ? params : undefined,
    });
  },

  getOwnerTenantDetails: (params?: { propertyId?: string; propertyCode?: string }) =>
    apiClient.get('/owners/tenants/details/', {
      params: {
        ...(params?.propertyId ? { property_id: params.propertyId } : {}),
        ...(params?.propertyCode ? { property_code: params.propertyCode } : {}),
      },
    }),

  recordOwnerTenantVacate: (payload: {
    phone?: string;
    joiningRequestId?: string;
    propertyId?: string;
    propertyCode?: string;
    vacatedDate?: string;
    vacatedTime?: string;
    markVacated?: boolean;
  }) => apiClient.post('/owners/tenants/vacate/', payload),

  updateJoiningRequestStatus: (
    requestId: string,
    status: 'Approved' | 'Rejected' | 'Pending',
    adminNote?: string,
    allotment?: {
      floor?: string;
      roomNumber?: string;
      bedNumber?: string;
      roomAcType?: 'AC' | 'Non-AC';
      sharing?: string;
      monthlyRent?: number;
    }
  ) =>
    apiClient.patch(`/owners/joining-requests/${requestId}/status/`, {
      status,
      adminNote: adminNote || '',
      floor: allotment?.floor,
      roomNumber: allotment?.roomNumber,
      bedNumber: allotment?.bedNumber,
      ...(allotment?.roomAcType ? { roomAcType: allotment.roomAcType } : {}),
      ...(allotment?.sharing ? { sharing: allotment.sharing } : {}),
      ...(allotment?.monthlyRent && allotment.monthlyRent > 0
        ? { monthlyRent: allotment.monthlyRent }
        : {}),
    }),

  reviewIdProof: (requestId: string, payload: ReviewIdProofPayload) =>
    apiClient.patch(`/owners/joining-requests/${requestId}/id-proof/`, payload),

  // Owner Scheduled Visits
  getOwnerScheduledVisits: async (params?: { status?: string; date?: string; propertyCode?: string }) => {
    const res = await apiClient.get('/owners/visits/', {
      params: {
        ...(params?.status && params.status !== 'All' ? { status: params.status } : {}),
        ...(params?.date ? { date: params.date } : {}),
        ...(params?.propertyCode && params.propertyCode.startsWith('PRP-')
          ? { property_code: params.propertyCode }
          : {}),
      },
    });
    if (!params?.status && !params?.date) {
      setOwnerVisitsFromResponse(res.data);
    }
    return res;
  },

  updateOwnerScheduledVisitStatus: async (
    visitId: string,
    status: 'Completed' | 'Cancelled' | 'No Show' | 'Scheduled' | string,
    adminNote?: string
  ) => {
    const res = await apiClient.patch(`/owners/visits/${visitId}/`, {
      status,
      adminNote: adminNote || '',
    });
    refreshOwnerScheduledVisitsCount().catch(() => {});
    return res;
  },

  // Owner OTP-Verified Tenant Registration with Aadhaar KYC & Bed Allotment
  sendTenantRegistrationOtp: (mobile: string) =>
    apiClient.post('/owners/tenants/send-otp/', { mobile }),

  verifyTenantRegistrationOtp: (mobile: string, otp: string) =>
    apiClient.post('/owners/tenants/verify-otp/', { mobile, otp }),

  registerTenantWithKyc: (payload: {
    propertyId?: string;
    name: string;
    phone: string;
    aadhaarNumber: string;
    aadhaarFrontImage: string;
    aadhaarBackImage?: string;
    floor?: string;
    roomNumber: string;
    bedNumber: string;
    monthlyRent: number;
    checkInDate: string;
    checkInTime?: string;
    roomAcType?: string;
    isAc?: boolean;
    sharing?: string;
  }) => apiClient.post('/owners/tenants/register/', payload),
};
