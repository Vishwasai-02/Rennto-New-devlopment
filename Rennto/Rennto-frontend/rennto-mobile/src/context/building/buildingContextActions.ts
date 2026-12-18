import React from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BASE_URL, { fetchWithAuth } from '../../config/Api';
import { Floor, Room, Tenant } from '../../app/owner-mobile/screens/dashboard/domain/building.types';
import { BLOCKED_TENANTS_KEY } from './buildingUtils';
import {
  createNewFloor,
  removeFloorFromList,
  createNewRoom,
  removeRoomFromList,
  incrementBed,
  decrementBed,
  updateRoomBeds,
  allotTenantToRoom,
  removeTenantFromFloors,
  setTenantBlockedStatus,
  validateManualTenantAllotment,
} from './floorOperations';

export function computeBuildingMetrics(floors: Floor[]) {
  let roomsCount = 0;
  let bedsCount = 0;
  let occupiedCount = 0;

  floors.forEach((floor) => {
    roomsCount += (floor.rooms || []).length;
    (floor.rooms || []).forEach((room) => {
      bedsCount += Number(room.beds || 0);
      occupiedCount += Array.isArray(room.tenants) ? room.tenants.length : 0;
    });
  });

  return {
    totalRooms: roomsCount,
    totalBeds: bedsCount,
    occupiedBeds: occupiedCount,
    vacantBeds: Math.max(0, bedsCount - occupiedCount),
  };
}

export function computeAllTenants(floors: Floor[], blockedTenants: string[]) {
  return floors.flatMap((floor) =>
    floor.rooms.flatMap((room) =>
      room.tenants.map((tenant) => {
        const isBlocked =
          tenant.status === 'Blocked' ||
          Boolean(tenant.isBlocked) ||
          blockedTenants.includes(tenant.name.trim().toLowerCase());
        return {
          ...tenant,
          status: isBlocked ? 'Blocked' : tenant.status || 'Active',
          isBlocked,
          floorLabel: floor.label,
          roomLabel: room.label,
        };
      })
    )
  );
}

interface BuildingContextActionParams {
  floors: Floor[];
  activeFloorIndex: number;
  setFloors: React.Dispatch<React.SetStateAction<Floor[]>>;
  setActiveFloorIndex: React.Dispatch<React.SetStateAction<number>>;
  setBlockedTenants: React.Dispatch<React.SetStateAction<string[]>>;
  saveLocalFloors: (updatedFloors: Floor[]) => Promise<void>;
  isTenantBlocked: (name: string, phone?: string) => boolean;
}

export function createBuildingContextActions({
  floors,
  activeFloorIndex,
  setFloors,
  setActiveFloorIndex,
  setBlockedTenants,
  saveLocalFloors,
  isTenantBlocked,
}: BuildingContextActionParams) {
  const addFloor = (): Floor => {
    const { newFloor, updatedFloors } = createNewFloor(floors);
    setFloors(updatedFloors);
    setActiveFloorIndex(updatedFloors.length - 1);
    saveLocalFloors(updatedFloors);
    return newFloor;
  };

  const removeFloor = (floorId: string): boolean => {
    const res = removeFloorFromList(floors, floorId);
    if (!res.success) {
      if (res.error) Alert.alert('Cannot Remove Floor', res.error);
      return false;
    }
    const updated = res.updatedFloors!;
    setFloors(updated);
    if (activeFloorIndex >= updated.length) {
      setActiveFloorIndex(Math.max(0, updated.length - 1));
    }
    saveLocalFloors(updated);
    return true;
  };

  const addRoom = (floorId: string): Room | null => {
    const res = createNewRoom(floors, floorId);
    if (!res.newRoom || !res.updatedFloors) return null;
    setFloors(res.updatedFloors);
    saveLocalFloors(res.updatedFloors);
    return res.newRoom;
  };

  const removeRoom = (floorId: string, roomId: string): boolean => {
    const res = removeRoomFromList(floors, floorId, roomId);
    if (!res.success) {
      if (res.error) Alert.alert('Cannot Remove Room', res.error);
      return false;
    }
    setFloors(res.updatedFloors!);
    saveLocalFloors(res.updatedFloors!);
    return true;
  };

  const addBed = (floorId: string, roomId: string): boolean => {
    const updated = incrementBed(floors, floorId, roomId);
    setFloors(updated);
    saveLocalFloors(updated);
    return true;
  };

  const removeBed = (floorId: string, roomId: string): boolean => {
    const res = decrementBed(floors, floorId, roomId);
    if (!res.success) {
      if (res.error) Alert.alert('Cannot Remove Bed', res.error);
      return false;
    }
    setFloors(res.updatedFloors!);
    saveLocalFloors(res.updatedFloors!);
    return true;
  };

  const setRoomBeds = (floorId: string, roomId: string, count: number): boolean => {
    const res = updateRoomBeds(floors, floorId, roomId, count);
    if (!res.success) {
      if (res.error) Alert.alert('Bed Error', res.error);
      return false;
    }
    setFloors(res.updatedFloors!);
    saveLocalFloors(res.updatedFloors!);
    return true;
  };

  const saveTenant = (floorId: string, roomId: string, newTenant: Omit<Tenant, 'id'>): boolean => {
    if (isTenantBlocked(newTenant.name)) {
      Alert.alert('Candidate Blocked', 'You blocked this candidate. You cannot allot a room to a blocked candidate.');
      return false;
    }

    const targetFloor = floors.find((f) => f.id === floorId);
    const targetRoom = targetFloor?.rooms.find((r) => r.id === roomId);
    if (!targetRoom) {
      Alert.alert('Room Not Found', 'The selected room could not be found.');
      return false;
    }

    const validation = validateManualTenantAllotment(targetRoom, newTenant);
    if (!validation.allowed) {
      Alert.alert(validation.title || 'Cannot Allot Bed', validation.error || 'Room is full.');
      return false;
    }

    const tenantWithId: Tenant = { ...newTenant, id: `tenant-${Date.now()}` };
    const updated = allotTenantToRoom(floors, floorId, roomId, tenantWithId);
    setFloors(updated);
    saveLocalFloors(updated);
    const cleanP = newTenant.phone ? String(newTenant.phone).replace(/\D/g, '').slice(-10) : '';
    if (cleanP) {
      AsyncStorage.getItem('@deleted_tenant_ids')
        .then((raw) => {
          if (!raw) return;
          const list: string[] = JSON.parse(raw);
          if (!Array.isArray(list)) return;
          const filtered = list.filter((id) => id !== `phone-${cleanP}`);
          if (filtered.length !== list.length) {
            AsyncStorage.setItem('@deleted_tenant_ids', JSON.stringify(filtered)).catch(() => {});
          }
        })
        .catch(() => {});
    }
    Alert.alert('Success ✅', `${newTenant.name} has been allotted successfully!`);
    return true;
  };

  const deleteTenant = (tenantId: string) => {
    Alert.alert('Remove Tenant', 'Are you sure you want to remove this tenant?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          let tenantToRemove: Tenant | undefined;
          for (const f of floors) {
            for (const r of f.rooms) {
              const found = r.tenants.find((t) => t.id === tenantId);
              if (found) {
                tenantToRemove = found;
                break;
              }
            }
            if (tenantToRemove) break;
          }

          const updated = removeTenantFromFloors(floors, tenantId);
          setFloors(updated);
          saveLocalFloors(updated);

          // Save deleted tenant ID so background refresh/sync never brings this tenant back
          try {
            const rawDeleted = await AsyncStorage.getItem('@deleted_tenant_ids');
            const deletedList: string[] = rawDeleted ? JSON.parse(rawDeleted) : [];
            if (!deletedList.includes(tenantId)) {
              deletedList.push(tenantId);
            }
            if (tenantToRemove?.phone) {
              const cleanP = tenantToRemove.phone.replace(/\D/g, '').slice(-10);
              if (cleanP && !deletedList.includes(`phone-${cleanP}`)) {
                deletedList.push(`phone-${cleanP}`);
              }
            }
            await AsyncStorage.setItem('@deleted_tenant_ids', JSON.stringify(deletedList));
          } catch (e) {
            console.warn('Failed to track deleted tenant:', e);
          }

          // Record vacated snapshot (date + time) for Owner Tenant Details & notify backend
          const nowDt = new Date();
          const vacatedDate = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}-${String(nowDt.getDate()).padStart(2, '0')}`;
          const vacatedTime = nowDt.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          });
          if (tenantToRemove) {
            try {
              const rawVacated = await AsyncStorage.getItem('@vacated_tenants_history');
              const vacList: any[] = rawVacated ? JSON.parse(rawVacated) : [];
              vacList.unshift({
                ...tenantToRemove,
                id: `vacated-${tenantToRemove.id}-${nowDt.getTime()}`,
                status: 'Vacated',
                isVacated: true,
                checkOut: vacatedDate,
                vacatedDate,
                vacatedTime,
                vacatedAt: nowDt.toISOString(),
              });
              await AsyncStorage.setItem('@vacated_tenants_history', JSON.stringify(vacList.slice(0, 100)));
            } catch {}
          }

          if (tenantId.startsWith('tenant-req-') || tenantToRemove?.phone) {
            const reqId = tenantId.startsWith('tenant-req-')
              ? tenantId.replace('tenant-req-', '')
              : '';
            fetchWithAuth(`${BASE_URL}/api/owners/tenants/vacate/`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                joiningRequestId: reqId || undefined,
                phone: tenantToRemove?.phone || undefined,
                vacatedDate,
                vacatedTime,
                markVacated: true,
              }),
            }).catch(() => {});
          }
        },
      },
    ]);
  };

  const blockTenant = (tenantName: string, tenantId?: string) => {
    Alert.alert(
      'Block Candidate',
      `Are you sure you want to block ${tenantName}? This candidate will be blocked across all sections.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block Candidate',
          style: 'destructive',
          onPress: () => {
            const clean = tenantName.trim().toLowerCase();
            const updated = setTenantBlockedStatus(floors, clean, true, tenantId);
            setFloors(updated);
            saveLocalFloors(updated);

            setBlockedTenants((prev) => {
              const updatedList = Array.from(new Set([...prev, clean]));
              AsyncStorage.setItem(BLOCKED_TENANTS_KEY, JSON.stringify(updatedList)).catch(() => {});
              return updatedList;
            });
            Alert.alert('Candidate Blocked 🚫', `${tenantName} has been blocked across all sections.`);
          },
        },
      ]
    );
  };

  const unblockTenant = (tenantName: string) => {
    Alert.alert('Unblock Candidate', `Do you want to unblock ${tenantName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: () => {
          const clean = tenantName.trim().toLowerCase();
          const updated = setTenantBlockedStatus(floors, clean, false);
          setFloors(updated);
          saveLocalFloors(updated);

          setBlockedTenants((prev) => {
            const updatedList = prev.filter((n) => n !== clean);
            AsyncStorage.setItem(BLOCKED_TENANTS_KEY, JSON.stringify(updatedList)).catch(() => {});
            return updatedList;
          });
          Alert.alert('Candidate Unblocked', `${tenantName} has been unblocked.`);
        },
      },
    ]);
  };

  return {
    addFloor,
    removeFloor,
    addRoom,
    removeRoom,
    addBed,
    removeBed,
    setRoomBeds,
    saveTenant,
    deleteTenant,
    blockTenant,
    unblockTenant,
  };
}
