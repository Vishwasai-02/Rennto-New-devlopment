import { PropertyItem, FilterState } from '../types';

export interface CommercialScreenProps {
  navigation?: any;
  onBack?: () => void;
  properties?: PropertyItem[];
}

export interface CommercialFilterState extends FilterState {
  spaceType?: 'Office' | 'Retail' | 'Warehouse' | 'Coworking' | 'All';
  minAreaSqFt?: number;
}
