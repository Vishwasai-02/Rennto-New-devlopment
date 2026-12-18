export type TenantRequestCategory = 'New Tenant Joining' | 'Existing Tenant';

export type TenantRequestType =
  | 'New Tenant Joining'
  | 'Existing Tenant'
  | 'Room Change'
  | 'Tenant Shifting'
  | 'Vacate Hostel'
  | 'Floor Change'
  | 'Bed Change';

export type TenantRequestStatus = 'Pending' | 'Approved' | 'Rejected';

export interface TenantRequestItem {
  id: string;
  isRead?: boolean;
  requestSource?: 'joining_request' | 'stay_request';
  category: TenantRequestCategory;
  type: TenantRequestType;
  status: TenantRequestStatus;
  createdAt: string;
  createdAtIso?: string;

  // Tenant Details
  tenantName: string;
  phone: string;
  propertyId?: string;
  propertyCode?: string;
  propertyName: string;
  ownerName?: string;

  // New Tenant Joining Details
  checkInDate?: string;
  roomAcType?: 'AC' | 'Non-AC';
  sharing?: string;
  monthlyRent?: string | number;

  // Existing Tenant Allocation Details
  currentFloor?: string;
  currentRoom?: string;
  currentSharing?: string;
  currentBed?: number | string;

  // Requested Destination Details (Room Change & Tenant Shifting)
  destinationProperty?: string;
  requestedFloor?: string;
  requestedRoom?: string;
  requestedSharing?: string;
  requestedBed?: number | string;

  // Request Reason
  reason?: string;

  // Uploaded Documents
  aadhaarNumber?: string;
  aadhaarDocUrl?: string;
  aadhaarFrontImage?: string;
  aadhaarBackImage?: string;
  idProofStatus?: 'Not Submitted' | 'Submitted' | 'Approved' | 'Rejected';
  idProofSubmittedAt?: string;
  idProofReviewedAt?: string;
  idProofAdminNote?: string;
  paymentStatus?: 'Pending' | 'Advance Paid' | 'Fully Paid' | string;
  paymentType?: 'Advance' | 'Full' | string;
  paidAmount?: string;
  paymentTransactionId?: string;
  paidAt?: string;
  paymentReceiptUrl?: string;
  paymentReceiptAmount?: string;
  paymentDate?: string;
  paymentMode?: string;

  adminNote?: string;
}

export type RequestTypeFilterTab =
  | 'All Requests'
  | 'New Tenant Joining'
  | 'Existing Tenant'
  | 'Room Change'
  | 'Tenant Shifting'
  | 'Vacate Hostel';

export interface TenantRequestsContextType {
  requests: TenantRequestItem[];
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
    unreadPending: number;
  };
  typeCounts: {
    allRequests: number;
    newTenantJoining: number;
    existingTenant: number;
    roomChange: number;
    tenantShifting: number;
    vacateHostel: number;
  };
  addRequest: (
    req: Omit<TenantRequestItem, 'id' | 'status' | 'createdAt'> & {
      status?: TenantRequestStatus;
      createdAt?: string;
    }
  ) => void;
  updateRequestStatus: (
    id: string,
    status: TenantRequestStatus,
    adminNote?: string,
    allotment?: {
      floor?: string;
      roomNumber?: string;
      bedNumber?: string;
      roomAcType?: 'AC' | 'Non-AC';
      sharing?: string;
      monthlyRent?: number;
    }
  ) => Promise<boolean>;
  reviewIdProof: (
    id: string,
    status: 'Approved' | 'Rejected',
    adminNote?: string
  ) => Promise<void>;
  deleteRequest: (id: string) => void;
  refreshRequests: () => Promise<void>;
  markAllAsRead: () => void;
}
