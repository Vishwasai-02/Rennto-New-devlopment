export const STATES = [
  'Telangana',
  'Andhra Pradesh',
  'Karnataka',
  'Tamil Nadu',
  'Maharashtra',
  'Delhi NCR',
];

export const CITIES: Record<string, string[]> = {
  Telangana: [
    'Hyderabad',
    'Secunderabad',
    'Warangal',
    'Karimnagar',
    'Nizamabad',
    'Khammam',
  ],
  'Andhra Pradesh': [
    'Visakhapatnam',
    'Vijayawada',
    'Guntur',
    'Tirupati',
    'Nellore',
    'Rajahmundry',
  ],
  Karnataka: [
    'Bengaluru',
    'Mysuru',
    'Mangaluru',
    'Hubballi-Dharwad',
    'Belagavi',
  ],
  'Tamil Nadu': [
    'Chennai',
    'Coimbatore',
    'Madurai',
    'Tiruchirappalli',
    'Salem',
  ],
  Maharashtra: [
    'Mumbai',
    'Pune',
    'Navi Mumbai',
    'Thane',
    'Nagpur',
    'Nashik',
  ],
  'Delhi NCR': [
    'New Delhi',
    'Gurugram',
    'Noida',
    'Greater Noida',
    'Ghaziabad',
    'Faridabad',
  ],
};

export { AREAS, getAreasForCity } from './areas.data';
