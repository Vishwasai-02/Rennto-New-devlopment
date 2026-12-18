import { Floor, Room, Tenant } from '../../app/owner-mobile/screens/dashboard/domain/building.types';

export function parseBedNumber(rawBed: unknown): number {
  if (typeof rawBed === 'number' && Number.isFinite(rawBed)) return rawBed;
  const digits = String(rawBed ?? '').replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export function getRoomBedState(room?: Room | null): {
  totalBeds: number;
  occupiedBeds: number[];
  availableBeds: number[];
  isRoomFull: boolean;
} {
  const totalBeds = Math.max(1, Number(room?.beds) || 1);
  const tenants = Array.isArray(room?.tenants) ? room.tenants : [];
  const occupiedBeds = tenants.map((t) => parseBedNumber(t.bed)).filter((b) => b > 0);
  const availableBeds: number[] = [];
  for (let b = 1; b <= totalBeds; b++) {
    if (!occupiedBeds.includes(b)) {
      availableBeds.push(b);
    }
  }
  const isRoomFull = tenants.length >= totalBeds || availableBeds.length === 0;
  return { totalBeds, occupiedBeds, availableBeds, isRoomFull };
}

export function validateManualTenantAllotment(
  room: Room,
  newTenant: Pick<Tenant, 'name' | 'phone' | 'bed'>
): { allowed: boolean; title?: string; error?: string } {
  const roomBeds = Math.max(1, Number(room.beds) || 1);
  const cleanPhone = newTenant.phone ? newTenant.phone.replace(/\D/g, '').slice(-10) : '';
  const cleanName = newTenant.name ? newTenant.name.trim().toLowerCase() : '';
  const existingOtherTenants = (room.tenants || []).filter((t) => {
    const tPhone = t.phone ? t.phone.replace(/\D/g, '').slice(-10) : '';
    const tName = t.name ? t.name.trim().toLowerCase() : '';
    if (cleanPhone && tPhone && cleanPhone === tPhone) return false;
    if (cleanName && tName && cleanName === tName) return false;
    return true;
  });

  const requestedBed = parseBedNumber(newTenant.bed) || 1;
  if (existingOtherTenants.length >= roomBeds || requestedBed < 1 || requestedBed > roomBeds) {
    return {
      allowed: false,
      title: 'Room Full',
      error: `Room ${room.label} has ${roomBeds} ${roomBeds === 1 ? 'bed' : 'beds'} and is already fully occupied.`,
    };
  }

  if (existingOtherTenants.some((t) => parseBedNumber(t.bed) === requestedBed)) {
    return {
      allowed: false,
      title: 'Bed Occupied',
      error: `Bed ${requestedBed} in Room ${room.label} is already occupied.`,
    };
  }

  return { allowed: true };
}

export function incrementBed(floors: Floor[], floorId: string, roomId: string): Floor[] {
  return floors.map((f) => {
    if (f.id !== floorId) return f;
    return {
      ...f,
      rooms: f.rooms.map((r) => {
        if (r.id !== roomId) return r;
        const nextBeds = r.beds + 1;
        return {
          ...r,
          beds: nextBeds,
          sharing: `${nextBeds} Sharing`,
        };
      }),
    };
  });
}

export function decrementBed(
  floors: Floor[],
  floorId: string,
  roomId: string
): { success: boolean; updatedFloors?: Floor[]; error?: string } {
  const floor = floors.find((f) => f.id === floorId);
  if (!floor) return { success: false, error: 'Floor not found' };
  const room = floor.rooms.find((r) => r.id === roomId);
  if (!room) return { success: false, error: 'Room not found' };

  if (room.beds <= 1) {
    return { success: false, error: 'A room must have at least 1 bed.' };
  }

  if (room.beds <= room.tenants.length) {
    return {
      success: false,
      error: `All ${room.beds} beds in Room ${room.label} are currently occupied by tenants.`,
    };
  }

  return {
    success: true,
    updatedFloors: floors.map((f) => {
      if (f.id !== floorId) return f;
      return {
        ...f,
        rooms: f.rooms.map((r) => {
          if (r.id !== roomId) return r;
          const nextBeds = Math.max(1, r.beds - 1);
          return {
            ...r,
            beds: nextBeds,
            sharing: `${nextBeds} Sharing`,
          };
        }),
      };
    }),
  };
}

export function updateRoomBeds(
  floors: Floor[],
  floorId: string,
  roomId: string,
  count: number
): { success: boolean; updatedFloors?: Floor[]; error?: string } {
  const floor = floors.find((f) => f.id === floorId);
  if (!floor) return { success: false, error: 'Floor not found' };
  const room = floor.rooms.find((r) => r.id === roomId);
  if (!room) return { success: false, error: 'Room not found' };

  if (count < 1) {
    return { success: false, error: 'A room must have at least 1 bed.' };
  }

  if (count < room.tenants.length) {
    return {
      success: false,
      error: `Room ${room.label} already has ${room.tenants.length} occupied beds.`,
    };
  }

  return {
    success: true,
    updatedFloors: floors.map((f) => {
      if (f.id !== floorId) return f;
      return {
        ...f,
        rooms: f.rooms.map((r) => {
          if (r.id !== roomId) return r;
          return {
            ...r,
            beds: count,
            sharing: `${count} Sharing`,
          };
        }),
      };
    }),
  };
}

export function allotTenantToRoom(
  floors: Floor[],
  floorId: string,
  roomId: string,
  tenant: Tenant
): Floor[] {
  const cleanPhone = tenant.phone ? tenant.phone.replace(/\D/g, '').slice(-10) : '';
  const cleanName = tenant.name ? tenant.name.trim().toLowerCase() : '';

  // 1. Remove this tenant from any existing room across all floors (vacating previous bed on room change)
  const cleanedFloors = floors.map((floor) => ({
    ...floor,
    rooms: floor.rooms.map((room) => ({
      ...room,
      tenants: room.tenants.filter((t) => {
        if (t.id === tenant.id) return false;
        const tPhone = t.phone ? t.phone.replace(/\D/g, '').slice(-10) : '';
        const tName = t.name ? t.name.trim().toLowerCase() : '';
        if (cleanPhone && tPhone && cleanPhone === tPhone) return false;
        if (cleanName && tName && cleanName === tName) return false;
        return true;
      }),
    })),
  }));

  // 2. Add tenant to destination room without expanding its configured bed capacity
  return cleanedFloors.map((floor) => {
    if (floor.id !== floorId) return floor;
    return {
      ...floor,
      rooms: floor.rooms.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          tenants: [...room.tenants, tenant],
        };
      }),
    };
  });
}

export function removeTenantFromFloors(floors: Floor[], tenantId: string): Floor[] {
  return floors.map((floor) => ({
    ...floor,
    rooms: floor.rooms.map((room) => ({
      ...room,
      tenants: room.tenants.filter((t) => t.id !== tenantId),
    })),
  }));
}

export function setTenantBlockedStatus(
  floors: Floor[],
  cleanName: string,
  isBlocked: boolean,
  tenantId?: string
): Floor[] {
  return floors.map((floor) => ({
    ...floor,
    rooms: floor.rooms.map((room) => ({
      ...room,
      tenants: room.tenants.map((t) => {
        if (t.name.trim().toLowerCase() === cleanName || (tenantId && t.id === tenantId)) {
          return {
            ...t,
            status: isBlocked ? 'Blocked' : 'Active',
            isBlocked,
          };
        }
        return t;
      }),
    })),
  }));
}

export function allotExistingResidentHelper(
  floors: Floor[],
  req: {
    tenantName: string;
    phone: string;
    floor: string;
    roomNumber: string;
    bedNumber: string | number;
    monthlyRent: string | number;
    checkInDate: string;
    aadhaarNumber?: string;
  }
): { success: boolean; updatedFloors?: Floor[] } {
  if (!floors || floors.length === 0) return { success: false };

  const normFloorStr = String(req.floor || '').toLowerCase().trim();
  const floorDigits = normFloorStr.replace(/\D/g, '');

  let targetFloor =
    floors.find(
      (f) =>
        f.label.toLowerCase().trim() === normFloorStr ||
        (floorDigits && String(f.floorNo) === floorDigits)
    ) || floors[0];

  if (!targetFloor) return { success: false };

  const normRoomStr = String(req.roomNumber || '').toLowerCase().trim();
  const roomDigits = normRoomStr.replace(/\D/g, '');

  let targetRoom = targetFloor.rooms.find(
    (r) =>
      String(r.roomNo).toLowerCase().trim() === normRoomStr ||
      r.label.toLowerCase().trim() === normRoomStr ||
      (roomDigits && String(r.roomNo).replace(/\D/g, '') === roomDigits)
  );

  if (!targetRoom) {
    for (const fl of floors) {
      const rm = fl.rooms.find(
        (r) =>
          String(r.roomNo).toLowerCase().trim() === normRoomStr ||
          r.label.toLowerCase().trim() === normRoomStr ||
          (roomDigits && String(r.roomNo).replace(/\D/g, '') === roomDigits)
      );
      if (rm) {
        targetFloor = fl;
        targetRoom = rm;
        break;
      }
    }
  }

  const bedDigits = String(req.bedNumber || '1').replace(/\D/g, '');
  const bedNum = parseInt(bedDigits, 10) || 1;

  if (!targetRoom) {
    const newRoomNumber = req.roomNumber || '101';
    const parsedNo = parseInt(roomDigits, 10);
    const newRoom: Room = {
      id: `room-${Date.now()}`,
      roomNo: !isNaN(parsedNo) && parsedNo > 0 ? parsedNo : newRoomNumber,
      label: `Room ${newRoomNumber}`,
      beds: Math.max(bedNum, 2),
      tenants: [],
    };
    targetFloor.rooms.push(newRoom);
    targetRoom = newRoom;
  }

  const cleanPhone = String(req.phone || '').trim().replace(/\D/g, '').slice(-10);
  const alreadyAlloted = targetRoom.tenants.some(
    (t) =>
      ((cleanPhone && t.phone.replace(/\D/g, '').slice(-10) === cleanPhone) ||
        t.name.trim().toLowerCase() === req.tenantName.trim().toLowerCase()) &&
      Number(t.bed) === bedNum
  );

  if (alreadyAlloted) {
    return { success: true, updatedFloors: floors };
  }

  const rentClean = String(req.monthlyRent || '').startsWith('\u20b9')
    ? String(req.monthlyRent)
    : `\u20b9${req.monthlyRent}`;

  const newTenant: Tenant = {
    id: `tenant-existing-${Date.now()}`,
    name: req.tenantName,
    phone: req.phone,
    bed: bedNum,
    rent: rentClean,
    checkIn: req.checkInDate || new Date().toISOString().split('T')[0],
    aadharId: req.aadhaarNumber || '',
    floor: targetFloor.floorNo,
    roomno: typeof targetRoom.roomNo === 'number' ? targetRoom.roomNo : parseInt(roomDigits, 10) || 101,
    status: 'Active',
  };

  let updatedFloors = floors;
  if (bedNum > targetRoom.beds) {
    const bedRes = updateRoomBeds(floors, targetFloor.id, targetRoom.id, bedNum);
    if (bedRes.success && bedRes.updatedFloors) {
      updatedFloors = bedRes.updatedFloors;
    }
  }

  const finalFloors = allotTenantToRoom(updatedFloors, targetFloor.id, targetRoom.id, newTenant);
  return { success: true, updatedFloors: finalFloors };
}
