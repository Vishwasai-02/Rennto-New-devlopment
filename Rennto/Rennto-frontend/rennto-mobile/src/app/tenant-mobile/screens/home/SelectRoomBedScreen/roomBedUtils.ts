import { isRoomAc } from '../HostelDetailsScreen/hostel.data';

export interface BedItem {
  id: string;
  status: string;
  occupied: boolean;
  isMyBed?: boolean;
}

export interface RoomItem {
  id: string;
  title: string;
  isAc: boolean;
  price?: number;
  beds: BedItem[];
}

export function extractAvailableFloors(property: any): number[] {
  if (property?.floors && property.floors.length > 0) {
    return property.floors.map((fl: any, idx: number) => {
      if (fl.floorNo !== undefined && !isNaN(Number(fl.floorNo))) return Number(fl.floorNo);
      if (fl.floorNumber !== undefined && !isNaN(Number(fl.floorNumber))) return Number(fl.floorNumber);
      const match = String(fl.label || fl.name || '').match(/\d+/);
      return match ? parseInt(match[0], 10) : idx + 1;
    });
  }
  return [1, 2, 3, 4];
}

export function findActiveFloorObject(property: any, selectedFloor: number): any {
  return (
    property?.floors?.find((fl: any, idx: number) => {
      const match = String(fl.label || fl.name || '').match(/\d+/);
      const fn =
        fl.floorNo !== undefined && !isNaN(Number(fl.floorNo))
          ? Number(fl.floorNo)
          : fl.floorNumber !== undefined && !isNaN(Number(fl.floorNumber))
          ? Number(fl.floorNumber)
          : match
          ? parseInt(match[0], 10)
          : idx + 1;
      return fn === selectedFloor;
    }) || property?.floors?.[0]
  );
}

function getDefaultRooms(isAc: boolean): RoomItem[] {
  return [
    {
      id: 'Room 101',
      title: 'Room 101 (5 Sharing)',
      isAc,
      beds: [
        { id: 'Bed A (Window)', status: 'Available', occupied: false },
        { id: 'Bed B (Center)', status: 'Available', occupied: false },
        { id: 'Bed C (Door)', status: 'Available', occupied: false },
        { id: 'Bed D (Corner)', status: 'Available', occupied: false },
        { id: 'Bed E (Balcony)', status: 'Occupied', occupied: true },
      ],
    },
    {
      id: 'Room 102',
      title: 'Room 102 (5 Sharing)',
      isAc,
      beds: [
        { id: 'Bed A (Window)', status: 'Available', occupied: false },
        { id: 'Bed B (Center)', status: 'Available', occupied: false },
        { id: 'Bed C (Door)', status: 'Available', occupied: false },
        { id: 'Bed D (Corner)', status: 'Available', occupied: false },
        { id: 'Bed E (Balcony)', status: 'Available', occupied: false },
      ],
    },
    {
      id: 'Room 103',
      title: 'Room 103 (5 Sharing)',
      isAc,
      beds: [
        { id: 'Bed A (Window)', status: 'Available', occupied: false },
        { id: 'Bed B (Center)', status: 'Available', occupied: false },
        { id: 'Bed C (Door)', status: 'Available', occupied: false },
        { id: 'Bed D (Corner)', status: 'Available', occupied: false },
        { id: 'Bed E (Balcony)', status: 'Available', occupied: false },
      ],
    },
  ];
}

export function buildRoomsForFloor({
  activeFloorObj,
  selectedFloor,
  isAc,
  currentUserPhone,
}: {
  activeFloorObj: any;
  selectedFloor: number;
  isAc: boolean;
  currentUserPhone: string;
}): RoomItem[] {
  if (!activeFloorObj || !activeFloorObj.rooms || activeFloorObj.rooms.length === 0) {
    return getDefaultRooms(isAc);
  }

  return activeFloorObj.rooms.map((rm: any, rIdx: number) => {
    const roomNum =
      rm.roomNo ||
      rm.number ||
      rm.roomNumber ||
      rm.label ||
      `${selectedFloor}${rIdx + 1 < 10 ? '0' : ''}${rIdx + 1}`;
    const sharingStr =
      rm.sharing ||
      rm.sharingType ||
      rm.roomType ||
      (rm.beds ? `${rm.beds} Sharing` : '2 Sharing');
    const countMatch = String(sharingStr).match(/\d+/);
    const bedCount = Number(
      rm.beds ||
      rm.bedCount ||
      (countMatch ? parseInt(countMatch[0], 10) : 2)
    );
    const bedLabels = ['A (Window)', 'B (Center)', 'C (Door)', 'D (Corner)', 'E (Balcony)', 'F (Desk)'];

    const tenantsList = Array.isArray(rm.tenants) ? rm.tenants : [];
    const occupiedCount = tenantsList.length || Number(rm.occupiedBeds || 0);

    const beds = Array.from({ length: Math.min(bedCount, 6) }).map((_, bIdx) => {
      const bedNumberStr = String(bIdx + 1);
      const bedLetter = String.fromCharCode(65 + bIdx);
      let matchingOccupant: any = null;
      const isAssigned = tenantsList.some((t: any) => {
        if (!t) return false;
        const tBedRaw = String(t.bed || t.bedNumber || t.bedNo || '').trim().toLowerCase();
        const tBedDigits = tBedRaw.match(/\d+/)?.[0];
        const tBedLetter = tBedRaw.match(/[a-z]/)?.[0]?.toUpperCase();

        const matched = (
          t.bed === bIdx + 1 ||
          t.bed === bedNumberStr ||
          (tBedDigits && tBedDigits === bedNumberStr) ||
          (tBedLetter && tBedLetter === bedLetter) ||
          (tBedLetter && tBedLetter.charCodeAt(0) - 64 === bIdx + 1) ||
          (tBedDigits && parseInt(tBedDigits, 10) === bIdx + 1) ||
          tBedRaw.includes(`bed ${bedNumberStr}`) ||
          tBedRaw.includes(bedLabels[bIdx]?.toLowerCase() || '')
        );
        if (matched) {
          matchingOccupant = t;
          return true;
        }
        return false;
      });

      const occPhoneRaw =
        matchingOccupant?.phone ||
        matchingOccupant?.mobile ||
        matchingOccupant?.mobile_number ||
        matchingOccupant?.phoneNumber ||
        '';
      const occPhone = occPhoneRaw ? String(occPhoneRaw).replace(/[^0-9]/g, '').slice(-10) : '';
      const isMyBed = Boolean(currentUserPhone && occPhone && currentUserPhone === occPhone);
      const isOccupiedByOther = isAssigned && !isMyBed;
      const isOccupied = isOccupiedByOther || (tenantsList.length === 0 && bIdx < occupiedCount);

      return {
        id: `Bed ${bedLetter} (${bedLabels[bIdx]?.split(' ')[1] || bedNumberStr})`,
        status: isMyBed ? 'Your Bed' : isOccupied ? 'Occupied' : 'Available',
        occupied: isOccupied,
        isMyBed,
      };
    });

    const hasAcMeta =
      rm.isAc !== undefined ||
      rm.is_ac !== undefined ||
      rm.acType !== undefined ||
      rm.ac_type !== undefined;
    const roomIsAc = hasAcMeta ? isRoomAc(rm) : isAc;
    const roomPrice = parseFloat(rm.price || rm.rent || 0);

    return {
      id: `Room ${roomNum}`,
      title: `Room ${roomNum} (${sharingStr})`,
      isAc: roomIsAc,
      price: roomPrice > 0 ? roomPrice : undefined,
      beds,
    };
  });
}

export function computeSelectedRoomPrice({
  property,
  rooms,
  selectedRoom,
  isAc,
}: {
  property: any;
  rooms: RoomItem[];
  selectedRoom: string;
  isAc: boolean;
}): number {
  const baseRent = property?.priceValue ? Number(property.priceValue) : 9999;
  const acExtra = Number(property?.acExtraCharge || property?.raw?.ac_extra_charge || 1500);
  const selectedRoomMeta = rooms.find((r) => r.id === selectedRoom);
  return (
    selectedRoomMeta?.price ??
    (selectedRoomMeta
      ? selectedRoomMeta.isAc
        ? baseRent + acExtra
        : baseRent
      : isAc
      ? baseRent + acExtra
      : baseRent)
  );
}
