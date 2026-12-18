import React, { createContext, useContext, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OwnerAccountContext } from './OwnerAccountContext';
import { Floor, PropertyDetails } from '../app/owner-mobile/screens/dashboard/domain/building.types';
import {
  BuildingContextType,
  INITIAL_PROPERTY_DETAILS,
} from './building/buildingTypes';
import {
  parseStayType,
  convertFloors,
} from './building/buildingUtils';
import { saveLocalFloorsPersistence, loadBuildingData } from './building/buildingSync';
import { allotExistingResidentHelper } from './building/floorOperations';
import {
  computeAllTenants,
  computeBuildingMetrics,
  createBuildingContextActions,
} from './building/buildingContextActions';

export { parseStayType, convertFloors, INITIAL_PROPERTY_DETAILS };
export type { BuildingContextType };

const BuildingContext = createContext<BuildingContextType | undefined>(undefined);

export const BuildingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { selectedAccount } = useContext(OwnerAccountContext);
  const [property, setProperty] = useState<PropertyDetails>(INITIAL_PROPERTY_DETAILS);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [activeFloorIndex, setActiveFloorIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [blockedTenants, setBlockedTenants] = useState<string[]>([]);

  // Track whether the owner has made any local structural edits and which owner/property scope is loaded.
  const hasLocalEditsRef = useRef<boolean>(false);
  const lastOwnerScopeRef = useRef<string>('');
  const refreshSeqRef = useRef<number>(0);

  const saveLocalFloors = useCallback(async (updatedFloors: Floor[]) => {
    hasLocalEditsRef.current = true;
    await saveLocalFloorsPersistence(updatedFloors);
  }, []);

  const setOwnerData = useCallback((newProperty: PropertyDetails, newFloors: Floor[]) => {
    hasLocalEditsRef.current = true;
    const cleanP = newProperty?.ownerPhone
      ? String(newProperty.ownerPhone).replace(/\D/g, '').slice(-10)
      : '';
    if (cleanP) {
      lastOwnerScopeRef.current = `${cleanP}_${newProperty?.id || ''}`;
    }
    setProperty(newProperty);
    setFloors(newFloors);
    setActiveFloorIndex(0);
    saveLocalFloorsPersistence(newFloors);
  }, []);

  const resetBuildingData = useCallback(() => {
    refreshSeqRef.current += 1;
    hasLocalEditsRef.current = false;
    lastOwnerScopeRef.current = '';
    setProperty(INITIAL_PROPERTY_DETAILS);
    setFloors([]);
    setActiveFloorIndex(0);
    setBlockedTenants([]);
    setIsLoading(false);
  }, []);

  const refreshBuildingData = useCallback(async () => {
    const reqSeq = ++refreshSeqRef.current;
    try {
      setIsLoading(true);
      const applyBuildingResult = (data: any) => {
        if (data.blockedTenants) {
          setBlockedTenants(data.blockedTenants);
        }

        if (data.authInvalid || !data.ownerScopeKey) {
          resetBuildingData();
          return;
        }

        const nextScopeKey = data.ownerScopeKey || '';
        const scopeChanged = Boolean(nextScopeKey && lastOwnerScopeRef.current !== nextScopeKey);
        if (nextScopeKey) {
          lastOwnerScopeRef.current = nextScopeKey;
        }

        if (scopeChanged) {
          hasLocalEditsRef.current = Boolean(data.localFloors && data.localFloors.length > 0);
          setActiveFloorIndex(0);
          setProperty(data.property || INITIAL_PROPERTY_DETAILS);
          if (data.localFloors && data.localFloors.length > 0) {
            setFloors(data.localFloors);
          } else if (data.serverFloors && data.serverFloors.length > 0) {
            setFloors(data.serverFloors);
          } else {
            setFloors([]);
          }
          return;
        }

        if (data.property) {
          setProperty(data.property);
        }
        if (data.localFloors && data.localFloors.length > 0) {
          setFloors(data.localFloors);
          hasLocalEditsRef.current = true;
        } else if (!hasLocalEditsRef.current && data.serverFloors && data.serverFloors.length > 0) {
          setFloors(data.serverFloors);
        }
      };

      const data = await loadBuildingData({
        onCachedData: (cached) => {
          if (reqSeq !== refreshSeqRef.current) return;
          applyBuildingResult(cached);
        },
      });
      if (reqSeq !== refreshSeqRef.current) {
        return;
      }
      applyBuildingResult(data);
    } catch (err) {
      console.warn('Failed to load owner registration data:', err);
    } finally {
      if (reqSeq === refreshSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [resetBuildingData]);

  useEffect(() => {
    refreshBuildingData();
  }, [refreshBuildingData]);

  const selectedAccountKey = `${selectedAccount?.id || ''}_${selectedAccount?.phone || ''}`;
  const prevSelectedAccountKeyRef = useRef<string>('');
  useEffect(() => {
    if (!selectedAccount) {
      if (prevSelectedAccountKeyRef.current) {
        prevSelectedAccountKeyRef.current = '';
        resetBuildingData();
      }
      return;
    }
    if (prevSelectedAccountKeyRef.current && prevSelectedAccountKeyRef.current !== selectedAccountKey) {
      resetBuildingData();
      refreshBuildingData();
    }
    prevSelectedAccountKeyRef.current = selectedAccountKey;
  }, [selectedAccount, selectedAccountKey, refreshBuildingData, resetBuildingData]);

  // Derived metrics
  const { totalRooms, totalBeds, occupiedBeds, vacantBeds } = useMemo(
    () => computeBuildingMetrics(floors),
    [floors]
  );

  const currentFloor = floors[activeFloorIndex] || floors[0];

  const allTenants = useMemo(
    () => computeAllTenants(floors, blockedTenants),
    [floors, blockedTenants]
  );

  const isTenantBlocked = useCallback(
    (name: string, phone?: string): boolean => {
      if (!name) return false;
      const clean = name.trim().toLowerCase();
      if (blockedTenants.includes(clean)) return true;
      const foundInFloors = floors.some((f) =>
        f.rooms.some((r) =>
          r.tenants.some(
            (t) =>
              t.name.trim().toLowerCase() === clean &&
              (t.status === 'Blocked' || Boolean(t.isBlocked))
          )
        )
      );
      return foundInFloors;
    },
    [blockedTenants, floors]
  );

  const {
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
  } = createBuildingContextActions({
    floors,
    activeFloorIndex,
    setFloors,
    setActiveFloorIndex,
    setBlockedTenants,
    saveLocalFloors,
    isTenantBlocked,
  });

  const allotExistingResident = useCallback(
    (req: {
      tenantName: string;
      phone: string;
      floor: string;
      roomNumber: string;
      bedNumber: string | number;
      monthlyRent: string | number;
      checkInDate: string;
      aadhaarNumber?: string;
    }): boolean => {
      const res = allotExistingResidentHelper(floors, req);
      if (res.success && res.updatedFloors) {
        hasLocalEditsRef.current = true;
        setFloors(res.updatedFloors);
        saveLocalFloors(res.updatedFloors);
        const cleanP = req.phone ? String(req.phone).replace(/\D/g, '').slice(-10) : '';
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
        return true;
      }
      return res.success;
    },
    [floors, saveLocalFloors]
  );

  return (
    <BuildingContext.Provider
      value={{
        property,
        setProperty,
        floors,
        setFloors,
        setOwnerData,
        resetBuildingData,
        activeFloorIndex,
        setActiveFloorIndex,
        currentFloor,
        totalRooms,
        totalBeds,
        occupiedBeds,
        vacantBeds,
        allTenants,
        isLoading,
        refreshBuildingData,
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
        blockedTenants,
        isTenantBlocked,
        allotExistingResident,
      }}
    >
      {children}
    </BuildingContext.Provider>
  );
};

export const useBuilding = (): BuildingContextType => {
  const context = useContext(BuildingContext);
  if (!context) {
    throw new Error('useBuilding must be used within a BuildingProvider');
  }
  return context;
};

export default BuildingContext;
