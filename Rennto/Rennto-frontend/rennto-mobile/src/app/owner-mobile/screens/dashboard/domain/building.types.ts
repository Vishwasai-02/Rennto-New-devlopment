export interface Tenant {
  id: string;
  name: string;
  phone: string;
  bed: number;
  rent: string;
  checkIn: string;
  checkInTime?: string;
  checkOut?: string;
  vacatedDate?: string;
  vacatedTime?: string;
  vacatedAt?: string;
  isVacated?: boolean;
  roomAcType?: string;
  isAc?: boolean;
  sharing?: string;
  idUri?: string;
  aadhaarFrontImage?: string;
  aadhaarBackImage?: string;
  idProofStatus?: string;
  aadharId?: string;
  joiningRequestId?: string;
  hasApp?: boolean;
  floor?: number;
  roomno?: number;
  status?: string;
  isBlocked?: boolean;
  dueDate?: string;
}

export interface Room {
  id: string;
  roomNo: number | string;
  label: string;
  beds: number;
  tenants: Tenant[];
  isAc?: boolean;
  acType?: string;
  sharing?: string;
  rent?: number | string;
  price?: number | string;
  acExtraCharge?: number | string;
}

export interface Floor {
  id: string;
  floorNo: number;
  label: string;
  rooms: Room[];
}

export interface PropertyDetails {
  id: string;
  name: string;
  ownerName: string;
  ownerPhone: string;
  address: string;
  stayType: 'hostel' | 'apartment' | 'commercial';
  unreadCount: number;
  basicRent?: number | string;
  securityDeposit?: number | string;
  acExtraCharge?: number | string;
}

export type FilterMode = 'all' | 'occupied' | 'empty';
export type ViewMode = 'floor' | 'list';
export type OwnerNavTabKey =
  | 'Home'
  | 'Issues'
  | 'Payments'
  | 'Account'
  | 'Dashboard'
  | 'Tenants'
  | 'Finance'
  | 'More'
  | 'Propertie'
  | 'Properties'
  | 'My Property'
  | 'Service Disc'
  | 'Service Desk'
  | 'Revenue';
