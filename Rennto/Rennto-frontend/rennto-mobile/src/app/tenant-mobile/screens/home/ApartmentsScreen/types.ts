import { PropertyItem, FilterState, TabType } from '../types';

export interface ApartmentsScreenProps {
  navigation?: any;
  onBack?: () => void;
  properties?: PropertyItem[];
}

export interface ApartmentFilterState extends FilterState {
  bedrooms?: number | null;
  furnishing?: 'All' | 'Furnished' | 'Semi-Furnished' | 'Unfurnished';
}
