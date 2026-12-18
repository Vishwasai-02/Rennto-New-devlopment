import { PropertyItem, DistanceType, FacilityType } from '../types';

export type SharingOption = '1 Sharing' | '2 Sharing' | '3 Sharing' | '4 Sharing';

export interface HostelsScreenProps {
  navigation?: any;
  onBack?: () => void;
  onSelectProperty?: (property: PropertyItem) => void;
  properties?: PropertyItem[];
}

export interface HostelFilterState {
  state: string;
  city: string;
  area: string;
  distance: DistanceType | null;
  sharing: SharingOption | null;
  facilities: string[];
  maxPrice: number;
  sortBy: string;
}
