import { isRoomAc } from '../hostel.data';
import {
  formatLocalDate,
  formatLocalDateDDMMYYYY,
  formatDateToDDMMYYYY,
  parseCalendarDate,
  validateExistingTenantDate,
  validateNewTenantDate,
  formatToDateInput,
} from './bookingDateUtils';
import {
  pickExistingTenantDocument,
  submitExistingTenantRequest,
} from './existingTenantSubmission';
import type { SubmitExistingTenantParams } from './existingTenantSubmission';

export {
  formatLocalDate,
  formatLocalDateDDMMYYYY,
  formatDateToDDMMYYYY,
  parseCalendarDate,
  validateExistingTenantDate,
  validateNewTenantDate,
  formatToDateInput,
  pickExistingTenantDocument,
  submitExistingTenantRequest,
};
export type { SubmitExistingTenantParams };

export interface ParsedRoom {
  id: string;
  roomNo: string;
  sharing: string;
  isAc?: boolean;
  acType?: 'AC' | 'Non-AC';
  beds: string[];
  price?: number;
  tenants?: any[];
  occupiedBeds?: number;
  vacantBeds?: number;
}

const extractBedToken = (
  raw: unknown
): { normalized: string; digits?: string; letter?: string } => {
  const normalized = String(raw || '').trim().toLowerCase();
  const stripped = normalized.replace(/^bed\s*/i, '').trim();
  const digits = stripped.match(/\d+/)?.[0];
  const letterMatch = !digits ? stripped.match(/^([a-z])(?:\b|[^a-z]|$)/i) : null;
  const letter = letterMatch?.[1]?.toUpperCase();
  return { normalized, digits, letter };
};

export function findBedOccupant(bed: string, bedIndex: number, tenants?: any[]): any {
  if (!Array.isArray(tenants) || tenants.length === 0) return null;

  const { normalized: bedStr, digits: bedDigits, letter: bedLetter } = extractBedToken(bed);
  const bedIndexNumber = bedIndex + 1;

  for (const t of tenants) {
    if (!t) continue;
    const {
      normalized: tBedRaw,
      digits: tBedDigits,
      letter: tBedLetter,
    } = extractBedToken(t.bed || t.bedNumber || t.bedNo || '');

    // 1. Direct string or number match
    if (
      tBedRaw &&
      (tBedRaw === bedStr || tBedRaw === `bed ${bedIndexNumber}` || tBedRaw === String(bedIndexNumber))
    ) {
      return t;
    }

    // 2. Direct numeric value match (e.g. t.bed = 2 matching bedIndexNumber = 2 or 'Bed 2')
    if (typeof t.bed === 'number') {
      if (t.bed === bedIndexNumber) return t;
      if (bedDigits && t.bed === parseInt(bedDigits, 10)) return t;
    }

    // 3. Numeric digit match (e.g. Bed 1 vs 1)
    if (bedDigits && tBedDigits && bedDigits === tBedDigits) {
      return t;
    }

    // 4. Bed index number match (e.g. index 0 -> 1, t.bed is 1)
    if (!tBedDigits && !tBedLetter) continue;
    if (tBedDigits && parseInt(tBedDigits, 10) === bedIndexNumber && !bedDigits) {
      return t;
    }

    // 5. Letter match (e.g. Bed A vs A)
    if (bedLetter && tBedLetter && bedLetter === tBedLetter) {
      return t;
    }

    // 6. Letter to number match (A -> 1, B -> 2)
    if (bedLetter && tBedDigits) {
      const charCodeNum = bedLetter.charCodeAt(0) - 64;
      if (charCodeNum === parseInt(tBedDigits, 10)) {
        return t;
      }
    }
    if (bedDigits && tBedLetter) {
      const charCodeNum = tBedLetter.charCodeAt(0) - 64;
      if (charCodeNum === parseInt(bedDigits, 10)) {
        return t;
      }
    }
  }

  return null;
}

export function isOccupantMatchingTenant(
  occupant: any,
  tenantPhone?: string,
  tenantName?: string
): boolean {
  if (!occupant) return false;

  const occPhoneRaw =
    occupant.phone ||
    occupant.mobile ||
    occupant.mobile_number ||
    occupant.phoneNumber ||
    occupant.phone_number ||
    '';
  const cleanTenantPhone = tenantPhone ? String(tenantPhone).replace(/[^0-9]/g, '').slice(-10) : '';
  const cleanOccupantPhone = occPhoneRaw ? String(occPhoneRaw).replace(/[^0-9]/g, '').slice(-10) : '';

  if (cleanTenantPhone && cleanOccupantPhone && cleanTenantPhone === cleanOccupantPhone) {
    return true;
  }

  const cleanTenantName = tenantName ? String(tenantName).trim().toLowerCase() : '';
  const occNameRaw =
    occupant.name ||
    occupant.fullName ||
    occupant.full_name ||
    occupant.tenantName ||
    occupant.tenant_name ||
    '';
  const cleanOccupantName = occNameRaw ? String(occNameRaw).trim().toLowerCase() : '';

  if (
    cleanTenantName &&
    cleanOccupantName &&
    cleanTenantName.length > 2 &&
    cleanTenantName === cleanOccupantName
  ) {
    return true;
  }

  return false;
}

export interface DetectedAllotment {
  floorName: string;
  roomNo: string;
  bedLabel: string;
  rent: string;
  checkIn: string;
  occupant: any;
}

export function detectTenantPreAllotment(
  floors: ParsedFloor[],
  tenantPhone?: string,
  tenantName?: string
): DetectedAllotment | null {
  if (!tenantPhone && !tenantName) return null;

  for (const floor of floors) {
    for (const room of floor.rooms) {
      if (!Array.isArray(room.tenants)) continue;
      for (let bIdx = 0; bIdx < room.beds.length; bIdx++) {
        const bedLabel = room.beds[bIdx];
        const occupant = findBedOccupant(bedLabel, bIdx, room.tenants);
        if (occupant && isOccupantMatchingTenant(occupant, tenantPhone, tenantName)) {
          const rawRent = occupant.rent ? String(occupant.rent).replace(/[^0-9]/g, '') : '';
          return {
            floorName: floor.name,
            roomNo: room.roomNo,
            bedLabel,
            rent: rawRent || (room.price ? String(room.price) : ''),
            checkIn: occupant.checkIn || '',
            occupant,
          };
        }
      }
    }
  }
  return null;
}

export interface ParsedFloor {
  id: string;
  name: string;
  floorNumber: number;
  rooms: ParsedRoom[];
}

export function parseFloorsList(backendFloors: any[]): ParsedFloor[] {
  if (!Array.isArray(backendFloors) || backendFloors.length === 0) return [];

  return backendFloors.map((fl: any, fIdx: number) => {
    const fNum = fl.floorNumber !== undefined ? Number(fl.floorNumber) : fIdx + 1;
    const fName = String(fl.name || fl.floorName || fl.label || `Floor ${fNum}`);
    const rawRooms = Array.isArray(fl.rooms) ? fl.rooms : [];

    const rooms: ParsedRoom[] = rawRooms.map((rm: any, rIdx: number) => {
      const roomNo = String(rm.roomNumber || rm.roomNo || rm.number || `${fNum}0${rIdx + 1}`);
      const rawExplicitSharing = String(rm.sharingType || rm.sharing || '').trim();
      const match = rawExplicitSharing.match(/\d+/);
      const sharingBeds = match ? parseInt(match[0], 10) : 0;

      let rawBedCount = 0;
      if (rm.bedCount && !isNaN(Number(rm.bedCount))) {
        rawBedCount = Number(rm.bedCount);
      } else if (Array.isArray(rm.beds)) {
        rawBedCount = rm.beds.length;
      } else if (rm.beds && !isNaN(Number(rm.beds))) {
        rawBedCount = Number(rm.beds);
      }

      const rmTenants = Array.isArray(rm.tenants) ? rm.tenants : [];
      let maxOccupantBed = 0;
      rmTenants.forEach((t: any) => {
        const bVal = t.bed || t.bedNumber || t.bedNo || 0;
        const bMatch = String(bVal).match(/\d+/);
        if (bMatch) {
          const num = parseInt(bMatch[0], 10);
          if (num > maxOccupantBed) maxOccupantBed = num;
        }
      });

      const bedCount = Math.max(1, sharingBeds, rawBedCount, rmTenants.length, maxOccupantBed);
      const sharing = rawExplicitSharing
        ? (/^\d+$/.test(rawExplicitSharing) ? `${rawExplicitSharing} Sharing` : rawExplicitSharing)
        : `${bedCount} Sharing`;

      const existingBeds = (Array.isArray(rm.beds) && rm.beds.every((b: any) => typeof b === 'string'))
        ? (rm.beds as string[])
        : [];

      const beds: string[] = [];
      const totalBedsCount = Math.max(bedCount, existingBeds.length);
      for (let b = 1; b <= totalBedsCount; b++) {
        beds.push(existingBeds[b - 1] || `Bed ${b}`);
      }

      const roomIsAc = isRoomAc(rm);

      return {
        id: String(rm.id || `room-${roomNo}-${rIdx}`),
        roomNo,
        sharing,
        isAc: roomIsAc,
        acType: roomIsAc ? 'AC' : 'Non-AC',
        beds,
        price: rm.price || rm.rent,
        tenants: rmTenants,
      };
    });

    return {
      id: String(fl.id || `floor-${fNum}-${fIdx}`),
      name: fName,
      floorNumber: fNum,
      rooms,
    };
  });
}
