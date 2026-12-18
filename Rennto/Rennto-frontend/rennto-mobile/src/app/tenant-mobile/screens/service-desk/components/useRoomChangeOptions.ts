import { useState, useEffect, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { bookingApi } from '../../../../../services/api/bookingApi';
import { propertyApi } from '../../../../../services/api/propertyApi';
import { tenantApi } from '../../../../../services/api/tenantApi';
import { getCachedMyJoiningRequests } from '../../../../../services/api/tenantBookingCache';
import { getCachedPropertyList } from '../../home/TenantHomeScreen/propertyMapper';
import {
  formatBedLabel,
  formatFloorLabel,
  formatSharingLabel,
  normalizeAcLabel,
} from '../../home/HostelDetailsScreen/allottedRoomUtils';
import {
  ParsedFloor,
  ParsedRoom,
  findBedOccupant,
  isOccupantMatchingTenant,
  parseFloorsList,
} from '../../home/HostelDetailsScreen/components/existingTenantUtils';

export interface ActiveStaySummary {
  propertyId: string;
  propertyName: string;
  floor: string;
  roomNumber: string;
  bedNumber: string;
  sharing: string;
  roomAcType: string;
}

export interface BedSlotOption {
  id: string;
  label: string;
  rawLabel: string;
  occupied: boolean;
  isCurrentBed: boolean;
  statusLabel: 'Available' | 'Occupied';
}

export interface EnrichedRoomOption {
  room: ParsedRoom;
  sharingLabel: string;
  acLabel: string;
  rentValue: number;
  beds: BedSlotOption[];
  availableCount: number;
}

const normalizeToken = (val: unknown): string =>
  String(val || '')
    .trim()
    .toLowerCase()
    .replace(/^(floor|room|bed)\s+/i, '');

function sortSharingOptions(options: Set<string>): string[] {
  const list = Array.from(options).filter(Boolean);
  list.sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ''), 10) || 99;
    const numB = parseInt(b.replace(/\D/g, ''), 10) || 99;
    return numA - numB || a.localeCompare(b);
  });
  return ['All', ...list];
}

export function buildRoomBedSlots(
  room: ParsedRoom,
  rawRoom: any,
  currentUserPhone: string,
  currentUserName: string,
  activeStay: ActiveStaySummary | null
): BedSlotOption[] {
  const rawBeds = Array.isArray(rawRoom?.beds) ? rawRoom.beds : [];
  const normRoomNo = normalizeToken(room.roomNo);
  const stayRoomNo = normalizeToken(activeStay?.roomNumber);
  const stayBedNo = normalizeToken(activeStay?.bedNumber);
  const stayBedDigits = stayBedNo.replace(/\D/g, '');
  const fallbackOccupiedCount =
    (!Array.isArray(room.tenants) || room.tenants.length === 0) && Number(rawRoom?.occupiedBeds) > 0
      ? Number(rawRoom.occupiedBeds)
      : 0;

  return room.beds.map((bedLabel, bIdx) => {
    const occupant = findBedOccupant(bedLabel, bIdx, room.tenants);
    const rawBedObj = rawBeds[bIdx];
    const rawBedOccupied = Boolean(
      rawBedObj &&
        typeof rawBedObj === 'object' &&
        (rawBedObj.occupied === true ||
          rawBedObj.isOccupied === true ||
          String(rawBedObj.status || '').toLowerCase() === 'occupied')
    );

    const bedDigits = bedLabel.replace(/\D/g, '');
    const isStayCurrentBed = Boolean(
      activeStay &&
        stayRoomNo &&
        normRoomNo === stayRoomNo &&
        (normalizeToken(bedLabel) === stayBedNo ||
          Boolean(bedDigits && stayBedDigits && bedDigits === stayBedDigits))
    );
    const isMatchedTenant = isOccupantMatchingTenant(occupant, currentUserPhone, currentUserName);
    const isCurrentBed = isStayCurrentBed || isMatchedTenant;
    const occupied =
      Boolean(occupant) || rawBedOccupied || isCurrentBed || bIdx < fallbackOccupiedCount;

    return {
      id: `${room.id}-bed-${bIdx + 1}`,
      label: formatBedLabel(bedLabel),
      rawLabel: bedLabel,
      occupied,
      isCurrentBed,
      statusLabel: occupied ? 'Occupied' : 'Available',
    };
  });
}

export function useRoomChangeOptions(visible: boolean) {
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [activeStay, setActiveStay] = useState<ActiveStaySummary | null>(null);
  const [rawFloors, setRawFloors] = useState<any[]>([]);
  const [currentUserPhone, setCurrentUserPhone] = useState('');
  const [currentUserName, setCurrentUserName] = useState('');

  const [preferredSharing, setPreferredSharing] = useState<string>('All');
  const [selectedFloor, setSelectedFloor] = useState<string>('');
  const [selectedRoomNo, setSelectedRoomNo] = useState<string>('');
  const [selectedBed, setSelectedBed] = useState<string>('');

  const loadStayAndLayout = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      let profilePhone = '';
      let profileName = '';
      try {
        const storedProfile = await AsyncStorage.getItem('@tenant_profile_data');
        if (storedProfile) {
          const parsed = JSON.parse(storedProfile);
          profileName = String(parsed.fullName || parsed.name || '');
          profilePhone = String(parsed.mobileNumber || parsed.phone || '')
            .replace(/\D/g, '')
            .slice(-10);
        }
        const res = await tenantApi.getProfile();
        const p = res?.data?.data || res?.data;
        if (p) {
          profileName = String(p.fullName || p.name || profileName);
          const pPhone = String(p.mobileNumber || p.phone || '')
            .replace(/\D/g, '')
            .slice(-10);
          if (pPhone) profilePhone = pPhone;
        }
      } catch {
        // Ignore profile lookup errors
      }
      setCurrentUserName(profileName);
      setCurrentUserPhone(profilePhone);

      let stayRaw: any = null;
      try {
        const stayRes = await bookingApi.getMyStay();
        const payload = stayRes?.data?.data ?? stayRes?.data;
        if (payload?.hasActiveStay && payload?.stay) {
          stayRaw = payload.stay;
        }
      } catch {
        // fallback below
      }

      if (!stayRaw) {
        try {
          const reqRes = await bookingApi.getMyJoiningRequests();
          const list = reqRes?.data?.data ?? reqRes?.data ?? [];
          if (Array.isArray(list)) {
            stayRaw =
              list.find((r: any) => String(r.status).toLowerCase() === 'approved') || null;
          }
        } catch {
          const cached = getCachedMyJoiningRequests();
          stayRaw =
            cached.find((r: any) => String(r.status).toLowerCase() === 'approved') || null;
        }
      }

      if (!stayRaw) {
        setActiveStay(null);
        setRawFloors([]);
        return;
      }

      const propId = String(
        stayRaw.propertyId || stayRaw.propertyCode || stayRaw.rawRequest?.propertyId || ''
      ).trim();

      const summary: ActiveStaySummary = {
        propertyId: propId,
        propertyName: String(stayRaw.propertyName || stayRaw.propertyTitle || 'My Hostel'),
        floor: formatFloorLabel(stayRaw.floor || stayRaw.currentFloor || ''),
        roomNumber: String(stayRaw.roomNumber || stayRaw.currentRoom || '').trim(),
        bedNumber: formatBedLabel(stayRaw.bedNumber || stayRaw.currentBed || ''),
        sharing: formatSharingLabel(stayRaw.sharing || stayRaw.currentSharing || ''),
        roomAcType: normalizeAcLabel(stayRaw.roomAcType || stayRaw.room_ac_type),
      };
      setActiveStay(summary);

      const cachedProp = getCachedPropertyList().find(
        (p: any) =>
          String(p?.id || '').trim() === propId ||
          String(p?.propertyCode || '').trim() === propId
      );
      const initialFloors = cachedProp?.floors || cachedProp?.raw?.floors || cachedProp?.raw?.layout_data;
      if (Array.isArray(initialFloors) && initialFloors.length > 0) {
        setRawFloors(initialFloors);
      }

      if (propId) {
        try {
          const detailRes = await propertyApi.detail(propId);
          const propData = detailRes?.data?.data ?? detailRes?.data;
          const freshFloors = propData?.floors || propData?.layout_data || [];
          if (Array.isArray(freshFloors)) {
            setRawFloors(freshFloors);
          }
        } catch {
          if (!Array.isArray(initialFloors) || initialFloors.length === 0) {
            setLoadError('Unable to load latest hostel rooms right now.');
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      void loadStayAndLayout();
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, loadStayAndLayout]);

  const floorsList: ParsedFloor[] = useMemo(() => parseFloorsList(rawFloors), [rawFloors]);

  const activeSelectedFloor = useMemo(() => {
    if (floorsList.length === 0) return '';
    return floorsList.some((fl) => fl.name === selectedFloor)
      ? selectedFloor
      : floorsList[0].name;
  }, [floorsList, selectedFloor]);

  const sharingOptions = useMemo(() => {
    const tiers = new Set<string>();
    floorsList.forEach((fl) => {
      fl.rooms.forEach((rm) => {
        const label = formatSharingLabel(rm.sharing);
        if (label) tiers.add(label);
      });
    });
    return sortSharingOptions(tiers);
  }, [floorsList]);

  const rawFloorMap = useMemo(() => {
    const map = new Map<string, any>();
    rawFloors.forEach((fl: any, fIdx: number) => {
      const fNum = fl?.floorNumber !== undefined ? Number(fl.floorNumber) : fIdx + 1;
      const fName = String(fl?.name || fl?.floorName || fl?.label || `Floor ${fNum}`);
      map.set(fName, fl);
    });
    return map;
  }, [rawFloors]);

  const activeFloor = useMemo(
    () => floorsList.find((fl) => fl.name === activeSelectedFloor),
    [floorsList, activeSelectedFloor]
  );

  const roomsOnSelectedFloor: EnrichedRoomOption[] = useMemo(() => {
    if (!activeFloor) return [];
    const rawFloor = rawFloorMap.get(activeFloor.name);
    const rawRooms = Array.isArray(rawFloor?.rooms) ? rawFloor.rooms : [];

    return activeFloor.rooms
      .map((room, rIdx) => {
        const rawRoom =
          rawRooms.find(
            (r: any) =>
              normalizeToken(r?.roomNumber || r?.roomNo || r?.number) ===
              normalizeToken(room.roomNo)
          ) || rawRooms[rIdx];
        const sharingLabel = formatSharingLabel(room.sharing) || '1 Sharing';
        const acLabel = normalizeAcLabel(room.acType, Boolean(room.isAc));
        const rentValue = Number(room.price || rawRoom?.rent || rawRoom?.price || 0) || 0;
        const beds = buildRoomBedSlots(
          room,
          rawRoom,
          currentUserPhone,
          currentUserName,
          activeStay
        );
        const availableCount = beds.filter((b) => !b.occupied).length;
        return { room, sharingLabel, acLabel, rentValue, beds, availableCount };
      })
      .filter(
        (opt) => preferredSharing === 'All' || opt.sharingLabel === preferredSharing
      );
  }, [activeFloor, rawFloorMap, currentUserPhone, currentUserName, activeStay, preferredSharing]);

  const activeRoomOption = useMemo(
    () => roomsOnSelectedFloor.find((opt) => opt.room.roomNo === selectedRoomNo) || null,
    [roomsOnSelectedFloor, selectedRoomNo]
  );

  const selectedBedSlot = useMemo(
    () => activeRoomOption?.beds.find((b) => b.label === selectedBed) || null,
    [activeRoomOption, selectedBed]
  );

  const handleSelectSharingFilter = (sharing: string) => {
    setPreferredSharing(sharing);
    if (
      sharing !== 'All' &&
      activeRoomOption &&
      activeRoomOption.sharingLabel !== sharing
    ) {
      setSelectedRoomNo('');
      setSelectedBed('');
    }
  };

  const handleSelectFloor = (floorName: string) => {
    setSelectedFloor(floorName);
    setSelectedRoomNo('');
    setSelectedBed('');
  };

  const handleSelectRoom = (roomNo: string) => {
    setSelectedRoomNo(roomNo);
    setSelectedBed('');
  };

  const resetRoomSelection = () => {
    setPreferredSharing('All');
    setSelectedRoomNo('');
    setSelectedBed('');
    if (floorsList.length > 0) {
      setSelectedFloor(floorsList[0].name);
    }
  };

  return {
    loading,
    loadError,
    activeStay,
    floorsList,
    sharingOptions,
    preferredSharing,
    selectedFloor: activeSelectedFloor,
    selectedRoomNo,
    selectedBed,
    roomsOnSelectedFloor,
    activeRoomOption,
    selectedBedSlot,
    handleSelectSharingFilter,
    handleSelectFloor,
    handleSelectRoom,
    setSelectedBed,
    resetRoomSelection,
  };
}
