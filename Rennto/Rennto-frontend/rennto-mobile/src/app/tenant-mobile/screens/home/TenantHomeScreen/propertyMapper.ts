import { CategoryType, PropertyItem } from '../types';

let cachedPropertyList: PropertyItem[] = [];

export function getCachedPropertyList(): PropertyItem[] {
  return cachedPropertyList;
}

export function setCachedPropertyList(items: PropertyItem[]): void {
  if (Array.isArray(items) && items.length > 0) {
    cachedPropertyList = items;
  }
}

export const CURATED_HOSTEL_COVERS = [
  'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
];

export function mapApiPropertyToItem(p: any): PropertyItem {
  const stayType = p.stayType || p.propertyType || 'Hostel';
  const cat: CategoryType =
    stayType.toLowerCase().includes('apartment')
      ? 'Apartment'
      : stayType.toLowerCase().includes('commercial')
        ? 'Commercial'
        : 'Hostel';

  let rentNum = 0;
  if (p.basicRent !== undefined && p.basicRent !== null && p.basicRent !== '') {
    rentNum = parseFloat(p.basicRent);
  } else if (p.basic_rent !== undefined && p.basic_rent !== null && p.basic_rent !== '') {
    rentNum = parseFloat(p.basic_rent);
  } else if (p.step2?.property_details?.basic_rent !== undefined && p.step2?.property_details?.basic_rent !== '') {
    rentNum = parseFloat(p.step2.property_details.basic_rent);
  } else if (p.priceValue !== undefined && p.priceValue !== null && !isNaN(Number(p.priceValue))) {
    rentNum = Number(p.priceValue);
  } else if (p.price) {
    const m = String(p.price).replace(/,/g, '').match(/\d+(\.\d+)?/);
    if (m) rentNum = parseFloat(m[0]);
  }

  // Check if any room has rent/price if basicRent is not yet set
  if ((!rentNum || isNaN(rentNum) || rentNum <= 0) && Array.isArray(p.floors)) {
    for (const fl of p.floors) {
      if (Array.isArray(fl.rooms)) {
        for (const rm of fl.rooms) {
          const rPrice = parseFloat(rm.price || rm.rent || 0);
          if (rPrice > 0 && (rentNum === 0 || rPrice < rentNum)) {
            rentNum = rPrice;
          }
        }
      }
    }
  }

  const hasRent = Boolean(rentNum && !isNaN(rentNum) && rentNum > 0);
  const priceDisplay = hasRent ? `₹${rentNum.toLocaleString('en-IN')} / month` : 'Rent on Request';

  const locStr =
    p.locationName ||
    p.location_name ||
    (typeof p.location === 'string' && p.location.trim() ? p.location.trim() : null) ||
    (p.address?.addressLine1
      ? `${p.address.addressLine1}${p.address.city ? `, ${p.address.city}` : ''}`
      : typeof p.address === 'string' && p.address.trim()
      ? p.address.trim()
      : 'Location on request');

  const rawCover =
    p.coverImage ||
    p.cover_image ||
    p.cover ||
    (typeof p.image === 'string' ? p.image : (p.image?.uri || null)) ||
    p.step2?.property_details?.cover_image ||
    (Array.isArray(p.galleryImages) && p.galleryImages.length > 0 ? p.galleryImages[0] : null) ||
    (Array.isArray(p.gallery_images) && p.gallery_images.length > 0 ? p.gallery_images[0] : null);

  let coverUri: any = null;
  if (typeof rawCover === 'string' && rawCover.trim().length > 0) {
    coverUri = { uri: rawCover.trim() };
  } else if (rawCover && typeof rawCover === 'object' && rawCover.uri) {
    coverUri = rawCover;
  } else if (p.image && typeof p.image !== 'string') {
    coverUri = p.image;
  } else {
    coverUri = { uri: CURATED_HOSTEL_COVERS[Math.abs(String(p.id || p.name || '0').split('').reduce((acc: number, c: string) => acc + c.charCodeAt(0), 0)) % CURATED_HOSTEL_COVERS.length] };
  }

  const ownerName =
    p.ownerName ||
    p.owner_name ||
    (p.owner && typeof p.owner === 'object' && (p.owner.full_name || p.owner.fullName || p.owner.name)) ||
    (typeof p.owner === 'string' && !p.owner.startsWith('Owned by') ? p.owner : null) ||
    'Property Owner';

  const ownerPhone =
    p.ownerPhone ||
    p.owner_phone ||
    p.ownerMobile ||
    p.owner_mobile ||
    (p.owner && typeof p.owner === 'object' && (p.owner.mobile_number || p.owner.mobile || p.owner.phone)) ||
    '';

  const rawName = (p.name || p.propertyName || '').trim();
  let title = rawName;
  if (!title) {
    title =
      ownerName && ownerName !== 'Property Owner'
        ? `${ownerName}'s Property`
        : 'PG / Hostel';
  }

  const isVacant =
    !p.status ||
    ['ACTIVE', 'UNDER_REVIEW', 'SUBMITTED', 'DRAFT', 'VACANT', 'AVAILABLE'].includes(
      String(p.status).toUpperCase()
    );
  const status = isVacant ? 'VACANT' : p.status;

  const floors =
    Array.isArray(p.floors) && p.floors.length > 0
      ? p.floors
      : Array.isArray(p.layout_data) && p.layout_data.length > 0
      ? p.layout_data
      : [];

  const facilities =
    Array.isArray(p.facilities) && p.facilities.length > 0
      ? p.facilities
      : ['WiFi', 'Mess', 'Laundry', 'Air Conditioning', 'Power Backup', 'Security'];

  const totalFloorsCount =
    p.totalFloors ||
    p.total_floors ||
    (Array.isArray(floors) ? floors.length : 4);

  const acExtra =
    Number(p.acExtraCharge) ||
    Number(p.ac_extra_charge) ||
    Number(p.acCharges) ||
    Number(p.ac_charges) ||
    Number(p.acCost) ||
    Number(p.ac_cost) ||
    0;

  const secDeposit =
    Number(p.securityDeposit) ||
    Number(p.security_deposit) ||
    Number(p.deposit) ||
    Number(p.depositAmount) ||
    Number(p.deposit_amount) ||
    0;

  const baseRentVal =
    Number(p.basicRent) ||
    Number(p.basic_rent) ||
    (hasRent ? rentNum : 0);

  // Extract sharings
  const sharingSet = new Set<string>();
  if (Array.isArray(p.sharings)) {
    p.sharings.forEach((sh: any) => {
      if (typeof sh === 'string' && sh.trim()) sharingSet.add(sh.trim());
    });
  }
  if (Array.isArray(p.sharingTypes)) {
    p.sharingTypes.forEach((sh: any) => {
      if (typeof sh === 'string' && sh.trim()) sharingSet.add(sh.trim());
    });
  }
  if (Array.isArray(p.sharing_types)) {
    p.sharing_types.forEach((sh: any) => {
      if (typeof sh === 'string' && sh.trim()) sharingSet.add(sh.trim());
    });
  }
  if (Array.isArray(floors)) {
    floors.forEach((fl: any) => {
      const rooms = Array.isArray(fl.rooms)
        ? fl.rooms
        : Array.isArray(fl.floor_rooms)
        ? fl.floor_rooms
        : [];
      rooms.forEach((rm: any) => {
        let count = 0;
        const sharingStr = rm.sharing || rm.sharingType || rm.roomType || '';
        const countMatch = String(sharingStr).match(/\d+/);
        if (countMatch) {
          count = parseInt(countMatch[0], 10);
        } else if (rm.beds && !isNaN(Number(rm.beds))) {
          count = Number(rm.beds);
        } else if (rm.bedCount && !isNaN(Number(rm.bedCount))) {
          count = Number(rm.bedCount);
        } else if (rm.beds_count && !isNaN(Number(rm.beds_count))) {
          count = Number(rm.beds_count);
        } else if (typeof sharingStr === 'string') {
          const lower = sharingStr.toLowerCase();
          if (lower.includes('single') || lower.includes('one')) count = 1;
          else if (lower.includes('double') || lower.includes('two')) count = 2;
          else if (lower.includes('triple') || lower.includes('three')) count = 3;
          else if (lower.includes('four')) count = 4;
        }

        if (count > 0) {
          sharingSet.add(`${count} Sharing`);
        } else if (sharingStr && typeof sharingStr === 'string' && sharingStr.trim()) {
          sharingSet.add(sharingStr.trim());
        }
      });
    });
  }

  // If hostel and no specific room layout configured yet, default to standard hostel sharing options
  if (cat === 'Hostel' && sharingSet.size === 0) {
    ['1 Sharing', '2 Sharing', '3 Sharing', '4 Sharing'].forEach((sh) => sharingSet.add(sh));
  }

  const sharings = Array.from(sharingSet);

  return {
    id: String(p.id || p.propertyCode || 'prop-1'),
    title,
    status,
    type: stayType,
    address: locStr,
    price: priceDisplay,
    priceValue: hasRent ? rentNum : 0,
    distance: p.distance || '0.5 km away',
    category: cat,
    image: coverUri,
    owner: `Owned by ${ownerName}`,
    ownerName,
    ownerPhone,
    sharings,
    facilities,
    floors,
    galleryImages: Array.isArray(p.galleryImages) && p.galleryImages.length > 0 ? p.galleryImages : CURATED_HOSTEL_COVERS,
    coverImage: typeof rawCover === 'string' ? rawCover : undefined,
    stayCategory: p.stayCategory || 'Boys',
    totalFloors: totalFloorsCount,
    acExtraCharge: acExtra,
    securityDeposit: secDeposit,
    basicRent: baseRentVal,
    raw: p,
  };
}
