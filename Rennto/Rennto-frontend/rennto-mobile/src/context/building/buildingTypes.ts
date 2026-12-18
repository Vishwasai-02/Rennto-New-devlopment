import React from 'react';
import { Floor, Room, Tenant, PropertyDetails } from '../../app/owner-mobile/screens/dashboard/domain/building.types';

export interface BuildingContextType {
  property: PropertyDetails;
  setProperty: React.Dispatch<React.SetStateAction<PropertyDetails>>;
  floors: Floor[];
  setFloors: React.Dispatch<React.SetStateAction<Floor[]>>;
  setOwnerData: (newProperty: PropertyDetails, newFloors: Floor[]) => void;
  resetBuildingData: () => void;
  activeFloorIndex: number;
  setActiveFloorIndex: (index: number) => void;
  currentFloor: Floor | undefined;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  vacantBeds: number;
  allTenants: (Tenant & { floorLabel: string; roomLabel: string })[];
  isLoading: boolean;
  refreshBuildingData: () => Promise<void>;
  addFloor: () => Floor;
  removeFloor: (floorId: string) => boolean;
  addRoom: (floorId: string) => Room | null;
  removeRoom: (floorId: string, roomId: string) => boolean;
  addBed: (floorId: string, roomId: string) => boolean;
  removeBed: (floorId: string, roomId: string) => boolean;
  setRoomBeds: (floorId: string, roomId: string, count: number) => boolean;
  saveTenant: (floorId: string, roomId: string, newTenant: Omit<Tenant, 'id'>) => boolean;
  deleteTenant: (tenantId: string) => void;
  blockTenant: (tenantName: string, tenantId?: string) => void;
  unblockTenant: (tenantName: string) => void;
  blockedTenants: string[];
  isTenantBlocked: (name: string, phone?: string) => boolean;
  allotExistingResident: (req: {
    tenantName: string;
    phone: string;
    floor: string;
    roomNumber: string;
    bedNumber: string | number;
    monthlyRent: string | number;
    checkInDate: string;
    aadhaarNumber?: string;
  }) => boolean;
}

export const INITIAL_PROPERTY_DETAILS: PropertyDetails = {
  id: '',
  name: '',
  ownerName: '',
  ownerPhone: '',
  address: '',
  stayType: 'hostel',
  unreadCount: 0,
};
