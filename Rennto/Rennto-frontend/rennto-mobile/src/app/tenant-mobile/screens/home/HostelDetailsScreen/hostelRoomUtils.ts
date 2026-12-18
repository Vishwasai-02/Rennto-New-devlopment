export type SharingType = string;

export interface RoomPlan {
  id: SharingType;
  title: string;
  badge?: string;
  basePrice: number;
  acPrice: number;
  hasNonAc?: boolean;
  hasAc?: boolean;
  nonAcBedCount?: number;
  acBedCount?: number;
  features?: string[];
}

export function extractPropertyFloors(property: any): any[] {
  if (!property) return [];
  if (Array.isArray(property.floors) && property.floors.length > 0) return property.floors;
  if (Array.isArray(property.raw?.floors) && property.raw.floors.length > 0) return property.raw.floors;
  if (Array.isArray(property.raw?.layout_data) && property.raw.layout_data.length > 0) return property.raw.layout_data;
  return [];
}

export function getFloorRooms(fl: any): any[] {
  if (!fl) return [];
  if (Array.isArray(fl.rooms)) return fl.rooms;
  if (Array.isArray(fl.floor_rooms)) return fl.floor_rooms;
  return [];
}

export function isRoomAc(rm: any): boolean {
  if (!rm) return false;
  if (rm.isAc === true || rm.is_ac === true) return true;
  const acStr = String(rm.acType || rm.ac_type || rm.ac || '').trim().toUpperCase();
  if (acStr === 'AC' || acStr === 'A/C') return true;
  const isAcStr = String(rm.isAc ?? rm.is_ac ?? '').trim().toLowerCase();
  return isAcStr === 'true' || isAcStr === '1';
}

export function extractRoomSharingCount(rm: any): number {
  if (!rm) return 0;
  const sharingStr = rm.sharing || rm.sharingType || rm.roomType || '';
  const countMatch = String(sharingStr).match(/\d+/);
  if (countMatch) {
    return parseInt(countMatch[0], 10);
  }
  if (rm.beds && !isNaN(Number(rm.beds))) {
    return Number(rm.beds);
  }
  if (Array.isArray(rm.beds) && rm.beds.length > 0) {
    return rm.beds.length;
  }
  if (rm.bedCount && !isNaN(Number(rm.bedCount))) {
    return Number(rm.bedCount);
  }
  if (rm.beds_count && !isNaN(Number(rm.beds_count))) {
    return Number(rm.beds_count);
  }
  const lower = String(sharingStr).toLowerCase();
  if (lower.includes('single') || lower.includes('one')) return 1;
  if (lower.includes('double') || lower.includes('two')) return 2;
  if (lower.includes('triple') || lower.includes('three')) return 3;
  if (lower.includes('four')) return 4;
  return 0;
}

export function filterRoomPlansByAc(plans: RoomPlan[], isAcSelected: boolean): RoomPlan[] {
  return plans.filter((p) => (isAcSelected ? p.hasAc !== false : p.hasNonAc !== false));
}

export function checkPropertyHasAc(property: any): boolean {
  if (!property) return false;
  if (property.hasAc === false || property.has_ac === false) return false;

  const floors = extractPropertyFloors(property);
  let hasConfiguredRooms = false;
  for (const fl of floors) {
    const rooms = getFloorRooms(fl);
    if (rooms.length > 0) {
      hasConfiguredRooms = true;
      if (rooms.some((rm: any) => isRoomAc(rm))) {
        return true;
      }
    }
  }
  // When actual room layout exists, room AC flags are the source of truth
  if (hasConfiguredRooms) {
    return false;
  }

  const facilities: any[] = property.facilities || property.raw?.facilities || [];
  if (Array.isArray(facilities)) {
    const hasAcFac = facilities.some((f: any) => {
      const name = typeof f === 'string' ? f : f?.name || f?.title || '';
      const n = name.trim().toLowerCase();
      return (
        n === 'ac' ||
        n === 'air conditioner' ||
        n === 'air-conditioner' ||
        n === 'air conditioning' ||
        n.includes('air conditioner') ||
        n.includes('air conditioning')
      );
    });
    if (hasAcFac) return true;
  }

  const acExtra =
    Number(property.ac_extra_charge) ||
    Number(property.acExtraCharge) ||
    Number(property.raw?.ac_extra_charge) ||
    Number(property.raw?.acExtraCharge) ||
    0;
  if (acExtra > 0) return true;

  return false;
}

export function checkPropertyHasNonAc(property: any): boolean {
  if (!property) return true;
  if (property.hasNonAc === false || property.has_non_ac === false) return false;

  const floors = extractPropertyFloors(property);
  let hasConfiguredRooms = false;
  for (const fl of floors) {
    const rooms = getFloorRooms(fl);
    if (rooms.length > 0) {
      hasConfiguredRooms = true;
      if (rooms.some((rm: any) => !isRoomAc(rm))) {
        return true;
      }
    }
  }
  if (hasConfiguredRooms) {
    return false;
  }

  return true;
}

export function extractSharingPlansFromProperty(
  property: any,
  baseRentNumber?: number,
  customAcExtraCharge?: number
): RoomPlan[] {
  const propertyHasAc = checkPropertyHasAc(property);
  const extraAc =
    typeof customAcExtraCharge === 'number' && !isNaN(customAcExtraCharge)
      ? customAcExtraCharge
      : Number(property?.acExtraCharge) ||
        Number(property?.raw?.acExtraCharge) ||
        Number(property?.acCharges) ||
        Number(property?.raw?.acCharges) ||
        Number(property?.raw?.ac_extra_charge) ||
        Number(property?.raw?.acCost) ||
        0;

  const base =
    Number(property?.basicRent) ||
    Number(property?.raw?.basicRent) ||
    Number(property?.raw?.basic_rent) ||
    (baseRentNumber && baseRentNumber > 0 ? Number(baseRentNumber) : 9999);

  const floors = extractPropertyFloors(property);

  const sharingMap = new Map<
    number,
    {
      sharingStr: string;
      nonAcPrices: number[];
      acPrices: number[];
      genericPrices: number[];
      nonAcRoomsCount: number;
      acRoomsCount: number;
    }
  >();

  if (floors.length > 0) {
    floors.forEach((fl: any) => {
      const rooms = getFloorRooms(fl);
      rooms.forEach((rm: any) => {
        const count = extractRoomSharingCount(rm);
        const sharingStr = rm.sharing || rm.sharingType || rm.roomType || '';

        if (count > 0) {
          const rPrice = parseFloat(rm.price || rm.rent || 0);
          const isAcRoom = isRoomAc(rm);

          if (!sharingMap.has(count)) {
            sharingMap.set(count, {
              sharingStr: sharingStr || `${count} Sharing`,
              nonAcPrices: [],
              acPrices: [],
              genericPrices: [],
              nonAcRoomsCount: 0,
              acRoomsCount: 0,
            });
          }

          const entry = sharingMap.get(count)!;
          if (isAcRoom) {
            entry.acRoomsCount += 1;
            if (rPrice > 0) entry.acPrices.push(rPrice);
          } else {
            entry.nonAcRoomsCount += 1;
            if (rPrice > 0) entry.nonAcPrices.push(rPrice);
          }
          if (rPrice > 0) {
            entry.genericPrices.push(rPrice);
          }
        }
      });
    });
  }

  if (sharingMap.size > 0) {
    const sortedCounts = Array.from(sharingMap.keys()).sort((a, b) => a - b);

    return sortedCounts.map((count) => {
      const info = sharingMap.get(count)!;
      const id = `${count} Sharing`;
      const title = count === 1 ? 'Private Room (1 Sharing)' : `${count} Sharing Room`;

      let badge: string | undefined = undefined;
      if (count === 1) badge = 'Premium';
      else if (count === 2) badge = 'Spacious';
      else if (count === 3) badge = 'Popular';
      else if (count >= 4) badge = 'Budget';

      let basePrice: number;
      let acPrice: number;

      // 1. Base price (Non-AC price)
      if (info.nonAcPrices.length > 0) {
        basePrice = Math.min(...info.nonAcPrices);
      } else if (info.genericPrices.length > 0) {
        basePrice = Math.min(...info.genericPrices);
      } else {
        let factor = 1.0;
        if (count === 1) factor = 1.35;
        else if (count === 2) factor = 1.0;
        else if (count === 3) factor = 0.85;
        else if (count === 4) factor = 0.70;
        else if (count >= 5) factor = Math.max(0.4, 0.70 - (count - 4) * 0.1);

        basePrice = Math.round(base * factor);
      }

      // 2. AC price (Non-AC price + owner configured AC charge, or room's explicit AC price)
      if (info.acPrices.length > 0) {
        acPrice = Math.min(...info.acPrices);
        // If there were only AC rooms, derive base price backwards if needed
        if (info.nonAcPrices.length === 0 && info.genericPrices.length === info.acPrices.length && extraAc > 0) {
          basePrice = Math.max(0, acPrice - extraAc);
        }
      } else {
        acPrice = propertyHasAc ? basePrice + extraAc : basePrice;
      }

      const hasAc = info.acRoomsCount > 0;
      const hasNonAc = info.nonAcRoomsCount > 0;

      return {
        id,
        title,
        badge,
        basePrice,
        acPrice: hasAc || propertyHasAc ? acPrice : basePrice,
        hasNonAc,
        hasAc,
        nonAcBedCount: info.nonAcRoomsCount > 0 ? info.nonAcRoomsCount * count : undefined,
        acBedCount: info.acRoomsCount > 0 ? info.acRoomsCount * count : undefined,
      };
    });
  }

  return getRoomPlansForBasePrice(base, propertyHasAc ? extraAc : 0, propertyHasAc);
}

export function getRoomPlansForBasePrice(
  baseRent?: number,
  customAcExtra?: number,
  hasAcSupported: boolean = true
): RoomPlan[] {
  const base = baseRent && baseRent > 0 ? Number(baseRent) : 9999;
  const extra =
    hasAcSupported && typeof customAcExtra === 'number' && !isNaN(customAcExtra)
      ? customAcExtra
      : 0;
  return [
    {
      id: '1 Sharing',
      title: 'Private Room (1 Sharing)',
      badge: 'Premium',
      basePrice: Math.round(base * 1.35),
      acPrice: hasAcSupported ? Math.round(base * 1.35) + extra : Math.round(base * 1.35),
      hasAc: hasAcSupported,
      hasNonAc: true,
    },
    {
      id: '2 Sharing',
      title: '2 Sharing Room',
      badge: 'Spacious',
      basePrice: base,
      acPrice: hasAcSupported ? base + extra : base,
      hasAc: hasAcSupported,
      hasNonAc: true,
    },
    {
      id: '3 Sharing',
      title: '3 Sharing Room',
      badge: 'Popular',
      basePrice: Math.round(base * 0.85),
      acPrice: hasAcSupported ? Math.round(base * 0.85) + extra : Math.round(base * 0.85),
      hasAc: hasAcSupported,
      hasNonAc: true,
    },
    {
      id: '4 Sharing',
      title: '4 Sharing Room',
      badge: 'Budget',
      basePrice: Math.round(base * 0.7),
      acPrice: hasAcSupported ? Math.round(base * 0.7) + extra : Math.round(base * 0.7),
      hasAc: hasAcSupported,
      hasNonAc: true,
    },
  ];
}

export const ROOM_PLANS: RoomPlan[] = getRoomPlansForBasePrice(9999);
