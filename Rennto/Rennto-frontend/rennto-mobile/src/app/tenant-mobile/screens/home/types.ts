export type CategoryType = 'All' | 'Hostel' | 'Apartment' | 'Commercial';

export type DistanceType = '5 KM' | '10 KM' | '20 KM' | '50 KM';

export type FacilityType =
  | 'Wifi'
  | 'Parking'
  | 'Ac'
  | 'Gym'
  | 'Security'
  | 'Laundry'
  | 'Power Backup'
  | 'Elevator'
  | 'Cctv'
  | (string & {});

export interface FilterState {
  state: string;
  city: string;
  area: string;
  distance: DistanceType | null;
  category: CategoryType;
  facilities: FacilityType[];
  maxPrice: number;
  sortBy: string;
}

export interface PropertyItem {
  id: string;
  title: string;
  status: 'VACANT' | 'OCCUPIED' | string;
  type: string;
  address: string;
  price: string;
  priceValue: number;
  distance: string;
  category: CategoryType;
  image: any;
  owner?: string;
  ownerName?: string;
  ownerPhone?: string;
  sharings?: string[];
  facilities?: FacilityType[];
  floors?: any[];
  galleryImages?: string[];
  coverImage?: string;
  stayCategory?: string;
  totalFloors?: number;
  acExtraCharge?: number;
  securityDeposit?: number;
  basicRent?: number;
  raw?: any;
}

export type TabType = 'Home' | 'Issues' | 'Payments' | 'Profile';
