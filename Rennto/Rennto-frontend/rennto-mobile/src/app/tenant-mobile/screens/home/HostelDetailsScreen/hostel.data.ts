import { Ionicons } from '@expo/vector-icons';

export type { SharingType, RoomPlan } from './hostelRoomUtils';
export {
  extractPropertyFloors,
  getFloorRooms,
  isRoomAc,
  extractRoomSharingCount,
  filterRoomPlansByAc,
  checkPropertyHasAc,
  checkPropertyHasNonAc,
  extractSharingPlansFromProperty,
  getRoomPlansForBasePrice,
  ROOM_PLANS,
} from './hostelRoomUtils';

export interface HostelImageItem {
  id: string;
  source: any;
  title: string;
  category: string;
}

export const HOSTEL_IMAGE_ITEMS: HostelImageItem[] = [
  {
    id: 'img-1',
    source: require('../../../../../../assets/images/property_hostel_banner.jpg'),
    title: 'Hostel Main Entrance & Reception',
    category: 'Entrance',
  },
  {
    id: 'img-2',
    source: require('../../../../../../assets/images/hostel_bunk_room.jpg'),
    title: 'Sharing Room (Bunk Beds & Lockers)',
    category: 'Sharing Room',
  },
  {
    id: 'img-3',
    source: require('../../../../../../assets/images/hostel_room_beds.jpg'),
    title: 'Twin Sharing Room (Study Desks & AC)',
    category: '2 Sharing',
  },
  {
    id: 'img-4',
    source: require('../../../../../../assets/images/hostel_dining_mess.jpg'),
    title: 'Dining Area & Daily Mess Hall',
    category: 'Mess & Food',
  },
  {
    id: 'img-5',
    source: require('../../../../../../assets/images/step16.jpg'),
    title: 'Furnished Living & Storage Space',
    category: 'Interior',
  },
  {
    id: 'img-6',
    source: require('../../../../../../assets/images/tenantBackground1.jpg'),
    title: 'Student Coliving Common Lounge',
    category: 'Lounge',
  },
];

export const HOSTEL_IMAGES = HOSTEL_IMAGE_ITEMS.map((item) => item.source);

export interface AmenityConfig {
  name: string;
  sub: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const AMENITIES: AmenityConfig[] = [
  { name: '3 Meals Daily', sub: 'North & South Indian Included', icon: 'restaurant-outline' },
  { name: 'High-Speed Wi-Fi', sub: 'Unlimited high-speed internet', icon: 'wifi-outline' },
  { name: 'Daily Cleaning', sub: 'Housekeeping included', icon: 'sparkles-outline' },
  { name: 'Power Backup', sub: '24/7 Heavy Generator', icon: 'flash-outline' },
  { name: 'Geyser & Hot Water', sub: 'In every bathroom', icon: 'water-outline' },
  { name: 'RO Drinking Water', sub: 'Cold & Normal taps', icon: 'beaker-outline' },
  { name: 'Lift / Elevator', sub: 'All 4 floors', icon: 'swap-vertical-outline' },
  { name: 'Two-Wheeler Parking', sub: 'Covered parking', icon: 'bicycle-outline' },
  { name: 'Personal Desk', sub: 'Study table & wardrobe', icon: 'desktop-outline' },
  { name: 'Lounge & Fridge', sub: 'Common dining area', icon: 'tv-outline' },
];

export const FOOD_SCHEDULE = [
  {
    meal: 'Breakfast',
    time: '7:30 AM - 9:30 AM',
    items: 'Idli, Sambar, Dosa, Poha, Puri + Chai & Coffee',
  },
  {
    meal: 'Lunch',
    time: '12:30 PM - 2:30 PM',
    items: 'Steamed Rice, Dal Tadka, 2 Sabzi, Curd, Pickle, Papad',
  },
  {
    meal: 'Dinner',
    time: '7:45 PM - 10:00 PM',
    items: 'Hot Phulka Roti, Jeera Rice, Paneer/Curry, Dal, Sweet',
  },
];

export const ABOUT_HOSTEL_TEXT =
  'Welcome to Raju Luxury PG & Hostel. Located in Hitech City, Hyderabad, this premier coliving hostel is owned and managed directly by Raju.\n\nEnjoy quality facilities including 3 freshly prepared homestyle meals daily, high-speed fiber Wi-Fi on every floor, 24/7 power backup, lift access across all 4 floors, laundry washing machines, and dedicated owner assistance. Close to IT tech parks, metro, and supermarkets.';

export const HOSTEL_LOCATION_DETAILS = {
  address: 'Hitech City, Hyderabad, Telangana, 500081, India',
  area: 'Hitech City, Cyberabad',
  city: 'Hyderabad',
  pincode: '500081',
  state: 'Telangana',
  metroDistance: '5 min walk to Hitech City Metro',
  cyberTowersDistance: '1 km from Cyber Towers',
  latitude: 17.4483,
  longitude: 78.3842,
  mapImage: require('../../../../../../assets/images/map.png'),
};

export const NEARBY_LANDMARKS = [
  { name: 'Hitech City Metro Station', distance: '600 m', icon: 'train-outline' as const },
  { name: 'Cyber Towers', distance: '1.0 km', icon: 'business-outline' as const },
  { name: 'Mindspace IT Park', distance: '1.4 km', icon: 'laptop-outline' as const },
  { name: 'D-Mart Supermarket', distance: '400 m', icon: 'cart-outline' as const },
  { name: 'Medicover Hospital', distance: '900 m', icon: 'medkit-outline' as const },
];

export function resolveHostelHeaderImages(property: any): any[] {
  const rawCover =
    property?.coverImage ||
    property?.cover_image ||
    property?.raw?.cover_image ||
    property?.raw?.coverImage ||
    (typeof property?.image === 'string' ? property?.image : property?.image?.uri);

  const coverItem =
    rawCover && typeof rawCover === 'string' && rawCover.trim().length > 0
      ? { uri: rawCover.trim() }
      : property?.image && typeof property?.image === 'object' && property?.image?.uri
      ? property.image
      : null;

  const galleryList =
    property?.galleryImages && property.galleryImages.length > 0
      ? property.galleryImages
      : property?.raw?.gallery_images && property.raw.gallery_images.length > 0
      ? property.raw.gallery_images
      : [];

  const formattedGallery = galleryList.map((img: any) =>
    typeof img === 'string' &&
    (img.startsWith('http') || img.startsWith('file:') || img.startsWith('data:') || img.startsWith('content:'))
      ? { uri: img }
      : img
  );

  const combinedImages: any[] = [];
  if (coverItem) {
    combinedImages.push(coverItem);
  }

  const coverUriString = typeof coverItem === 'string' ? coverItem : coverItem?.uri;
  formattedGallery.forEach((imgItem: any) => {
    const itemUriString = typeof imgItem === 'string' ? imgItem : imgItem?.uri;
    if (!coverUriString || itemUriString !== coverUriString) {
      combinedImages.push(imgItem);
    }
  });

  return combinedImages.length > 0 ? combinedImages : HOSTEL_IMAGES;
}
