import {
  TenantRequestItem,
  TenantRequestCategory,
  TenantRequestType,
  TenantRequestStatus,
} from './tenantRequestTypes';

export function mapBackendJoiningRequest(item: any): TenantRequestItem {
  const isExisting =
    item.category === 'Existing Tenant' ||
    item.type === 'Existing Tenant' ||
    item.category === 'Existing Resident' ||
    item.type === 'Existing Resident';

  return {
    id: String(item.id),
    category: (isExisting ? 'Existing Tenant' : 'New Tenant Joining') as TenantRequestCategory,
    type: (isExisting ? 'Existing Tenant' : 'New Tenant Joining') as TenantRequestType,
    status: (
      item.status
        ? item.status.charAt(0).toUpperCase() + item.status.slice(1).toLowerCase()
        : 'Pending'
    ) as TenantRequestStatus,
    createdAt: item.createdAt || 'Recent',
    createdAtIso: item.createdAtIso || item.created_at || undefined,
    tenantName: item.tenantName || 'Tenant',
    phone: item.phone || '',
    propertyId: item.propertyId ? String(item.propertyId) : undefined,
    propertyCode: item.propertyCode ? String(item.propertyCode) : undefined,
    propertyName: item.propertyName || 'My Hostel',
    ownerName: item.ownerName || '',
    checkInDate: item.checkInDate || '',
    roomAcType: (item.roomAcType || 'Non-AC') as 'AC' | 'Non-AC',
    sharing: item.sharing || '1 Sharing',
    monthlyRent: item.monthlyRent
      ? typeof item.monthlyRent === 'number'
        ? `₹${Math.round(item.monthlyRent).toLocaleString('en-IN')}`
        : String(item.monthlyRent).startsWith('₹')
        ? item.monthlyRent
        : !isNaN(Number(item.monthlyRent))
        ? `₹${Math.round(Number(item.monthlyRent)).toLocaleString('en-IN')}`
        : item.monthlyRent
      : '₹6,500',
    currentFloor: item.floor || item.currentFloor || '',
    currentRoom: item.roomNumber || item.room_number || item.currentRoom || '',
    currentBed: item.bedNumber || item.bed_number || item.currentBed || '',
    currentSharing: item.sharing || '1 Sharing',
    reason: isExisting
      ? 'Existing resident allocation claim'
      : item.reason || '',
    adminNote: item.adminNote || '',
    aadhaarNumber: item.aadhaarNumber || '',
    aadhaarFrontImage: item.aadhaarFrontImage || '',
    aadhaarBackImage: item.aadhaarBackImage || '',
    idProofStatus: item.idProofStatus || 'Not Submitted',
    idProofSubmittedAt: item.idProofSubmittedAt || '',
    idProofReviewedAt: item.idProofReviewedAt || '',
    idProofAdminNote: item.idProofAdminNote || '',
    paymentStatus: item.paymentStatus || 'Pending',
    paymentType: item.paymentType || '',
    paidAmount: item.paidAmount || '',
    paymentTransactionId: item.paymentTransactionId || '',
    paidAt: item.paidAt || '',
    paymentReceiptUrl: item.paymentProofImage || item.paymentReceiptUrl || '',
    paymentReceiptAmount:
      item.paidAmount && item.paidAmount !== '0.00'
        ? (String(item.paidAmount).startsWith('₹') ? item.paidAmount : `₹${item.paidAmount}`)
        : item.monthlyRent
        ? (String(item.monthlyRent).startsWith('₹') ? item.monthlyRent : `₹${item.monthlyRent}`)
        : '',
    paymentDate: item.paidAt || item.createdAt || '',
    paymentMode: item.paymentType || 'UPI',
    requestSource: 'joining_request',
  };
}

export function mapBackendStayRequest(item: any): TenantRequestItem {
  const reqTypeRaw = String(item.requestType || item.type || 'Room Change');
  const isVacate = reqTypeRaw.toLowerCase().includes('vacat');
  const normalizedStatus = (
    item.status
      ? item.status.charAt(0).toUpperCase() + item.status.slice(1).toLowerCase()
      : 'Pending'
  ) as TenantRequestStatus;

  return {
    id: String(item.id),
    requestSource: 'stay_request',
    category: 'Existing Tenant',
    type: isVacate ? 'Vacate Hostel' : 'Room Change',
    status: normalizedStatus,
    createdAt: item.dateSubmitted || item.createdAt || 'Recent',
    createdAtIso: item.createdAtIso || item.created_at || undefined,
    tenantName: item.tenantName || 'Tenant',
    phone: item.tenantPhone || '',
    propertyId: item.propertyId ? String(item.propertyId) : undefined,
    propertyName: item.propertyName || 'My Hostel',
    ownerName: item.ownerName || '',
    checkInDate: item.effectiveDate || '',
    roomAcType: (item.roomAcType === 'AC' ? 'AC' : 'Non-AC') as 'AC' | 'Non-AC',
    sharing: item.preferredSharing || item.currentSharing || '',
    monthlyRent: item.requestedRent ? String(item.requestedRent) : undefined,
    currentFloor: item.currentFloor || '',
    currentRoom: item.currentRoom || '',
    currentBed: item.currentBed || '',
    currentSharing: item.currentSharing || '',
    requestedFloor: item.requestedFloor || '',
    requestedRoom: item.requestedRoom || '',
    requestedBed: item.requestedBed || '',
    requestedSharing: item.preferredSharing || item.requestedSharing || '',
    reason: item.reason || '',
    adminNote: item.adminNote || item.ownerNote || '',
    aadhaarNumber: item.aadhaarNumber || '',
    aadhaarFrontImage: item.aadhaarFrontImage || '',
    aadhaarBackImage: item.aadhaarBackImage || '',
    idProofStatus: item.idProofStatus || undefined,
  };
}
