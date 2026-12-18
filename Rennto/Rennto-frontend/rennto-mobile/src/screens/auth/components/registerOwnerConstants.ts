export interface LocalityPreset {
  name: string;
  area: string;
  pincode: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
}

export const ID_PROOF_TYPES = ['Aadhaar Card', 'PAN Card', 'Voter ID'];
export const STAY_TYPES = ['Hostel', 'Apartment', 'Commercial Space'];
export const LOCKED_STAY_TYPES = ['Apartment', 'Commercial Space'];
export const CATEGORY_MAP: Record<string, string[]> = {
  'Hostel': ['Boys', 'Girls', 'Coliving'],
  'Apartment': ['1 BHK', '2 BHK', '3 BHK', 'Studio'],
  'Commercial Space': ['Office Space', 'Retail / Shop', 'Co-working'],
};
export const DEFAULT_FACILITIES = ['WiFi', 'Mess', 'Laundry', 'Security', 'Parking', 'AC', 'Gym', 'TV', 'Hot Water'];

export const SAMPLE_COVER_IMAGE = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80';
export const SAMPLE_GALLERY_IMAGE = 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=600&q=80';

export const POPULAR_HOSTEL_LOCALITIES: LocalityPreset[] = [
  { name: 'Madhapur', area: 'Image Gardens / Ayyappa Society', pincode: '500081', city: 'Hyderabad', state: 'Telangana', lat: 17.4486, lon: 78.3908 },
  { name: 'Hitech City', area: 'Cyber Towers / Phase 2', pincode: '500081', city: 'Hyderabad', state: 'Telangana', lat: 17.4435, lon: 78.3772 },
  { name: 'Gachibowli', area: 'DLF Cyber City / Telecom Nagar', pincode: '500032', city: 'Hyderabad', state: 'Telangana', lat: 17.4401, lon: 78.3489 },
  { name: 'Kondapur', area: 'Botanical Garden Rd / Raghavendra Colony', pincode: '500084', city: 'Hyderabad', state: 'Telangana', lat: 17.4699, lon: 78.3578 },
  { name: 'KPHB Colony', area: 'Road No. 1 / JNTU', pincode: '500072', city: 'Hyderabad', state: 'Telangana', lat: 17.4933, lon: 78.3995 },
  { name: 'SR Nagar', area: 'Main Road / Ameerpet Hub', pincode: '500038', city: 'Hyderabad', state: 'Telangana', lat: 17.4375, lon: 78.4483 },
];

