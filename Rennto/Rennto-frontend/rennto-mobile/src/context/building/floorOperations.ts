import { Floor, Room } from '../../app/owner-mobile/screens/dashboard/domain/building.types';
import {
  parseBedNumber,
  getRoomBedState,
  validateManualTenantAllotment,
  incrementBed,
  decrementBed,
  updateRoomBeds,
  allotTenantToRoom,
  removeTenantFromFloors,
  setTenantBlockedStatus,
  allotExistingResidentHelper,
} from './floorTenantOperations';

export {
  parseBedNumber,
  getRoomBedState,
  validateManualTenantAllotment,
  incrementBed,
  decrementBed,
  updateRoomBeds,
  allotTenantToRoom,
  removeTenantFromFloors,
  setTenantBlockedStatus,
  allotExistingResidentHelper,
};

export function createNewFloor(floors: Floor[]): { newFloor: Floor; updatedFloors: Floor[] } {
  const nextFloorNo =
    floors.length > 0 ? Math.max(...floors.map((f) => f.floorNo)) + 1 : 1;
  const newFloorId = `floor-${Date.now()}`;
  const initialRoomNo = `${nextFloorNo}01`;

  const newFloor: Floor = {
    id: newFloorId,
    floorNo: nextFloorNo,
    label: `Floor ${nextFloorNo}`,
    rooms: [
      {
        id: `room-${initialRoomNo}-${Date.now()}`,
        roomNo: initialRoomNo,
        label: initialRoomNo,
        beds: 1,
        tenants: [],
      },
    ],
  };

  return {
    newFloor,
    updatedFloors: [...floors, newFloor],
  };
}

export function removeFloorFromList(
  floors: Floor[],
  floorId: string
): { success: boolean; updatedFloors?: Floor[]; error?: string } {
  const floorToRemove = floors.find((f) => f.id === floorId);
  if (!floorToRemove) return { success: false, error: 'Floor not found' };

  const hasTenants = floorToRemove.rooms.some((r) => r.tenants.length > 0);
  if (hasTenants) {
    return {
      success: false,
      error: 'This floor has active tenants allotted. Please reassign or vacate tenants first.',
    };
  }

  if (floors.length <= 1) {
    return { success: false, error: 'The building must have at least 1 floor.' };
  }

  return {
    success: true,
    updatedFloors: floors.filter((f) => f.id !== floorId),
  };
}

export function createNewRoom(
  floors: Floor[],
  floorId: string
): { newRoom: Room | null; updatedFloors?: Floor[] } {
  const floor = floors.find((f) => f.id === floorId);
  if (!floor) return { newRoom: null };

  const floorNo = floor.floorNo;
  const nextRoomSeq = floor.rooms.length + 1;
  const nextRoomNo = `${floorNo}${nextRoomSeq < 10 ? '0' : ''}${nextRoomSeq}`;
  const newRoomId = `room-${nextRoomNo}-${Date.now()}`;

  const newRoom: Room = {
    id: newRoomId,
    roomNo: nextRoomNo,
    label: nextRoomNo,
    beds: 1,
    sharing: '1 Sharing',
    tenants: [],
  };

  const updatedFloors = floors.map((f) => {
    if (f.id !== floorId) return f;
    return {
      ...f,
      rooms: [...f.rooms, newRoom],
    };
  });

  return { newRoom, updatedFloors };
}

export function removeRoomFromList(
  floors: Floor[],
  floorId: string,
  roomId: string
): { success: boolean; updatedFloors?: Floor[]; error?: string } {
  const floor = floors.find((f) => f.id === floorId);
  if (!floor) return { success: false, error: 'Floor not found' };

  const roomToRemove = floor.rooms.find((r) => r.id === roomId);
  if (!roomToRemove) return { success: false, error: 'Room not found' };

  if (roomToRemove.tenants.length > 0) {
    return {
      success: false,
      error: `Room ${roomToRemove.label} currently has active tenants. Vacate tenants first.`,
    };
  }

  if (floor.rooms.length <= 1) {
    return { success: false, error: 'Each floor must have at least 1 room.' };
  }

  return {
    success: true,
    updatedFloors: floors.map((f) => {
      if (f.id !== floorId) return f;
      return {
        ...f,
        rooms: f.rooms.filter((r) => r.id !== roomId),
      };
    }),
  };
}
