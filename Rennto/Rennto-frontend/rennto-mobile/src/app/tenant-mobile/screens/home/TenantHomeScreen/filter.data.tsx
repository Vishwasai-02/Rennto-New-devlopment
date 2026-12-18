import React from 'react';
import { DistanceType, CategoryType, FacilityType } from '../types';
import {
  GridIcon,
  BedIcon,
  BuildingIcon,
  ShopIcon,
  WifiIcon,
  ParkingIcon,
  AcIcon,
  GymIcon,
  SecurityIcon,
  LaundryIcon,
  PowerIcon,
  ElevatorIcon,
  CctvIcon,
} from './TenantIcons';

export { STATES, CITIES, AREAS, getAreasForCity } from './location.data';

export const SORT_OPTIONS = [
  'Recommended',
  'Price: Low to High',
  'Price: High to Low',
  'Nearest First',
];

export const DISTANCE_OPTIONS: DistanceType[] = ['5 KM', '10 KM', '20 KM', '50 KM'];

export interface CategoryOption {
  type: CategoryType;
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    type: 'All',
    label: 'All',
    renderIcon: (color: string) => <GridIcon size={22} color={color} />,
  },
  {
    type: 'Hostel',
    label: 'Hostel',
    renderIcon: (color: string) => <BedIcon size={22} color={color} />,
  },
  {
    type: 'Apartment',
    label: 'Apartment',
    renderIcon: (color: string) => <BuildingIcon size={22} color={color} />,
  },
  {
    type: 'Commercial',
    label: 'Commercial',
    renderIcon: (color: string) => <ShopIcon size={22} color={color} />,
  },
];

export interface FacilityOption {
  name: FacilityType;
  renderIcon: (color: string) => React.ReactNode;
}

export const ALL_FACILITIES: FacilityOption[] = [
  { name: 'Wifi', renderIcon: (c) => <WifiIcon size={16} color={c} /> },
  { name: 'Parking', renderIcon: (c) => <ParkingIcon size={16} color={c} /> },
  { name: 'Ac', renderIcon: (c) => <AcIcon size={16} color={c} /> },
  { name: 'Gym', renderIcon: (c) => <GymIcon size={16} color={c} /> },
  { name: 'Security', renderIcon: (c) => <SecurityIcon size={16} color={c} /> },
  { name: 'Laundry', renderIcon: (c) => <LaundryIcon size={16} color={c} /> },
  { name: 'Power Backup', renderIcon: (c) => <PowerIcon size={16} color={c} /> },
  { name: 'Elevator', renderIcon: (c) => <ElevatorIcon size={16} color={c} /> },
  { name: 'Cctv', renderIcon: (c) => <CctvIcon size={16} color={c} /> },
];
