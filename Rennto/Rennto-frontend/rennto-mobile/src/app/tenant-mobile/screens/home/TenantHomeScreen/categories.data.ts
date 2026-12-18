import { styles as s } from './TenantHomeScreen.styles';
import { CategoryType } from '../types';

export interface CategoryConfig {
  key: Exclude<CategoryType, 'All'>;
  label: string;
  cardStyle: any;
  imageStyle?: any;
  image: any;
  isComingSoon?: boolean;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    key: 'Hostel',
    label: 'Hostels',
    cardStyle: s.categoryHostels,
    imageStyle: s.categoryImageHostel,
    image: require('../../../../../../assets/images/hostelLogo.png'),
    isComingSoon: false,
  },
  {
    key: 'Apartment',
    label: 'Apartments',
    cardStyle: s.categoryApartments,
    imageStyle: s.categoryImageApartment,
    image: require('../../../../../../assets/images/apartmentLogo.png'),
    isComingSoon: true,
  },
  {
    key: 'Commercial',
    label: 'Commercial',
    cardStyle: s.categoryCommercial,
    imageStyle: s.categoryImageCommercial,
    image: require('../../../../../../assets/images/commercialLogo.png'),
    isComingSoon: true,
  },
];
