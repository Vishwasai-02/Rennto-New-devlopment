import {
  SharingType,
  extractPropertyFloors,
  getFloorRooms,
  isRoomAc,
} from './hostel.data';

export interface ResolvedAllottedBookingDetails {
  floor?: string;
  roomNumber?: string;
  bedNumber?: string;
  roomAcType: 'AC' | 'Non-AC';
  isAc: boolean;
  sharing?: SharingType;
  monthlyRent?: number;
}

const normalizeRoomToken = (value: unknown): string =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^(room|rm|floor|fl)\s*/i, '')
    .trim();

const parseExplicitAcFlag = (raw: unknown): 'AC' | 'Non-AC' | null => {
  if (raw === true || raw === 1) return 'AC';
  const norm = String(raw ?? '').trim().toUpperCase();
  if (!norm) return null;
  if (norm === 'AC' || norm === 'A/C' || norm === 'TRUE' || norm === '1') {
    return 'AC';
  }
  if (
    norm === 'NON-AC' ||
    norm === 'NON AC' ||
    norm === 'NONAC' ||
    norm === 'FALSE' ||
    norm === '0'
  ) {
    return 'Non-AC';
  }
  return null;
};

export const normalizeAcLabel = (raw: unknown, fallbackIsAc = false): 'AC' | 'Non-AC' =>
  parseExplicitAcFlag(raw) || (fallbackIsAc ? 'AC' : 'Non-AC');

export const formatSharingLabel = (raw: unknown): string => {
  const clean = String(raw ?? '').trim();
  if (!clean) return '';
  if (/^\d+$/.test(clean)) return `${clean} Sharing`;
  const lower = clean.toLowerCase();
  if (lower === 'single' || lower === 'one' || lower === '1 bed') return '1 Sharing';
  if (lower === 'double' || lower === 'two' || lower === '2 beds') return '2 Sharing';
  if (lower === 'triple' || lower === 'three' || lower === '3 beds') return '3 Sharing';
  if (/^\d+\s*beds?$/i.test(clean)) {
    const d = clean.match(/\d+/)?.[0];
    return d ? `${d} Sharing` : clean;
  }
  return clean;
};

export const formatFloorLabel = (raw: unknown): string => {
  const clean = String(raw ?? '').trim();
  if (!clean) return 'N/A';
  if (/^\d+$/.test(clean)) return `Floor ${clean}`;
  return clean;
};

export const formatRoomLabel = (raw: unknown): string => {
  const clean = String(raw ?? '').trim();
  if (!clean) return 'N/A';
  return /^room\b/i.test(clean) ? clean : `Room ${clean}`;
};

export const formatBedLabel = (raw: unknown): string => {
  const clean = String(raw ?? '').trim();
  if (!clean) return 'N/A';
  return /^bed\b/i.test(clean) ? clean : `Bed ${clean}`;
};

export const parseNumericRent = (raw: unknown): number => {
  const n = parseFloat(String(raw ?? '').replace(/[^0-9.]/g, ''));
  return !Number.isNaN(n) && n > 0 ? n : 0;
};

export const formatAllotmentStatus = (paymentStatus?: string, category?: string): string => {
  const isExisting = String(category || '').trim().toLowerCase().includes('existing');
  if (isExisting || paymentStatus === 'Fully Paid') return 'Resident Active ✅';
  if (paymentStatus === 'Advance Paid') return 'Advance Paid (Balance Due)';
  return 'Move-in Payment Pending';
};

const roomHasExplicitAcMeta = (rm: any): boolean =>
  rm != null &&
  (rm.isAc !== undefined ||
    rm.is_ac !== undefined ||
    rm.acType !== undefined ||
    rm.ac_type !== undefined ||
    rm.ac !== undefined);

const extractRoomSharingLabel = (rm: any): string => {
  if (!rm) return '';
  const explicit = formatSharingLabel(rm.sharing || rm.sharingType || '');
  if (explicit) return explicit;
  if (rm.bedCount && !Number.isNaN(Number(rm.bedCount))) return `${rm.bedCount} Sharing`;
  if (Array.isArray(rm.beds) && rm.beds.length > 0) return `${rm.beds.length} Sharing`;
  if (typeof rm.beds === 'number' && rm.beds > 0) return `${rm.beds} Sharing`;
  return '';
};

const findMatchedRoomInProperty = (
  property: any,
  floorValue?: unknown,
  roomValue?: unknown
): { room: any; floorName: string } | null => {
  const targetRoom = normalizeRoomToken(roomValue);
  if (!targetRoom) return null;

  const targetFloor = normalizeRoomToken(floorValue);
  const targetFloorDigits = targetFloor.replace(/\D/g, '');
  const floors = extractPropertyFloors(property);
  let fallbackMatch: { room: any; floorName: string } | null = null;

  for (const fl of floors) {
    const rawFloorLabel = String(
      fl?.name || fl?.label || fl?.floorName || (fl?.floorNumber !== undefined ? `Floor ${fl.floorNumber}` : '')
    ).trim();
    const floorNameNorm = normalizeRoomToken(fl?.name || fl?.label || fl?.floorName);
    const floorNumNorm =
      fl?.floorNumber !== undefined
        ? String(fl.floorNumber)
        : fl?.floorNo !== undefined
          ? String(fl.floorNo)
          : '';
    const floorMatches =
      Boolean(targetFloor) &&
      (floorNameNorm === targetFloor ||
        floorNumNorm === targetFloor ||
        (Boolean(targetFloorDigits) && Boolean(floorNumNorm) && targetFloorDigits === floorNumNorm));

    const rooms = getFloorRooms(fl);
    for (const rm of rooms) {
      const rmToken = normalizeRoomToken(
        rm?.roomNumber || rm?.roomNo || rm?.number || rm?.label
      );
      if (rmToken && rmToken === targetRoom) {
        if (floorMatches) return { room: rm, floorName: rawFloorLabel };
        if (!fallbackMatch) fallbackMatch = { room: rm, floorName: rawFloorLabel };
      }
    }
  }

  return fallbackMatch;
};

/**
 * Resolves the booked/allotted floor, room, bed, type (AC vs Non-AC), sharing, and monthly rent
 * from the active joiningRequest and/or matched room inside property floors/layout,
 * independent of the UI browsing toggle state.
 */
export function resolveBookedOrAllottedDetails(
  property: any,
  joiningRequest: any
): ResolvedAllottedBookingDetails | null {
  if (!joiningRequest) return null;

  const rawFloor = joiningRequest.floor || joiningRequest.currentFloor || '';
  const rawRoom =
    joiningRequest.roomNumber || joiningRequest.room_number || joiningRequest.currentRoom || '';
  const rawBed =
    joiningRequest.bedNumber || joiningRequest.bed_number || joiningRequest.currentBed || '';
  const hasAllottedRoom = Boolean(String(rawRoom).trim() || String(rawBed).trim());

  const matched = findMatchedRoomInProperty(property, rawFloor, rawRoom);
  const matchedRoom = matched?.room || null;

  const reqAc =
    parseExplicitAcFlag(joiningRequest.roomAcType) ||
    parseExplicitAcFlag(joiningRequest.room_ac_type) ||
    (joiningRequest.isAc === true || joiningRequest.is_ac === true ? 'AC' : null);

  let resolvedAc: 'AC' | 'Non-AC' | null = reqAc;
  let roomAcChanged = false;
  if (matchedRoom && roomHasExplicitAcMeta(matchedRoom)) {
    const roomAc: 'AC' | 'Non-AC' = isRoomAc(matchedRoom) ? 'AC' : 'Non-AC';
    roomAcChanged = Boolean(reqAc && reqAc !== roomAc);
    if (hasAllottedRoom || !resolvedAc || roomAc === 'AC') {
      resolvedAc = roomAc;
    }
  }

  const finalAc: 'AC' | 'Non-AC' = resolvedAc || 'Non-AC';

  const reqSharing = formatSharingLabel(
    joiningRequest.sharing || joiningRequest.currentSharing || ''
  );
  const roomSharing = extractRoomSharingLabel(matchedRoom);
  const sharingChanged = Boolean(
    hasAllottedRoom && roomSharing && reqSharing && roomSharing.toLowerCase() !== reqSharing.toLowerCase()
  );
  const sharing = (hasAllottedRoom && roomSharing ? roomSharing : reqSharing || roomSharing) || undefined;

  const reqRent = parseNumericRent(joiningRequest.monthlyRent ?? joiningRequest.monthly_rent);
  const roomRent = parseNumericRent(matchedRoom?.rent ?? matchedRoom?.price);
  const isExisting = String(joiningRequest.category || joiningRequest.type || '')
    .toLowerCase()
    .includes('existing');
  const payStatus = joiningRequest.paymentStatus || joiningRequest.payment_status;
  const isPaid = payStatus === 'Fully Paid' || payStatus === 'Advance Paid';

  let monthlyRent: number | undefined;
  if (
    hasAllottedRoom &&
    !isExisting &&
    !isPaid &&
    roomRent > 0 &&
    (reqRent <= 0 || roomAcChanged || sharingChanged)
  ) {
    monthlyRent = roomRent;
  } else if (reqRent > 0) {
    monthlyRent = reqRent;
  } else if (roomRent > 0) {
    monthlyRent = roomRent;
  }

  return {
    floor: String(rawFloor || matched?.floorName || '').trim() || undefined,
    roomNumber: String(rawRoom).trim() || undefined,
    bedNumber: String(rawBed).trim() || undefined,
    roomAcType: finalAc,
    isAc: finalAc === 'AC',
    sharing,
    monthlyRent,
  };
}
