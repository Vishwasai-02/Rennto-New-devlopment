import React from 'react';
import { Alert, LayoutAnimation } from 'react-native';

export interface RoomItem {
  id: string;
  number: string;
  sharing: string;
  isAc?: boolean;
  acType?: 'AC' | 'Non AC';
  rent?: number;
  price?: number;
}

export interface FloorItem {
  id: string;
  name: string;
  rooms: RoomItem[];
}

export function buildFloorRooms(
  floorNum: number,
  count: number,
  defaultRent: number,
  startOffset = 0
): RoomItem[] {
  const newRooms: RoomItem[] = [];
  for (let i = 1; i <= count; i++) {
    const roomIdx = startOffset + i;
    newRooms.push({
      id: `r_${floorNum}_${Date.now()}_${roomIdx}`,
      number: `${floorNum}${roomIdx.toString().padStart(2, '0')}`,
      sharing: '1 Sharing',
      isAc: false,
      acType: 'Non AC',
      rent: defaultRent,
      price: defaultRent,
    });
  }
  return newRooms;
}

export function applyRoomsToSelectedFloors(
  prevFloors: FloorItem[],
  selectedFloorIds: string[],
  count: number,
  defaultRent: number
): FloorItem[] {
  return prevFloors.map((floor, floorIdx) => {
    if (!selectedFloorIds.includes(floor.id)) return floor;
    const extracted = parseInt(floor.name.replace(/\D/g, ''), 10);
    const floorNum = !isNaN(extracted) && extracted > 0 ? extracted : floorIdx + 1;
    return { ...floor, rooms: buildFloorRooms(floorNum, count, defaultRent) };
  });
}

export function buildFloorsToAdd(existingCount: number, count: number): FloorItem[] {
  const newFloors: FloorItem[] = [];
  for (let i = 1; i <= count; i++) {
    const floorNum = existingCount + i;
    newFloors.push({
      id: `f${floorNum}_${Date.now()}_${i}`,
      name: `Floor ${floorNum}`,
      rooms: [],
    });
  }
  return newFloors;
}

export function removeFloorsAndRenumber(floors: FloorItem[], selectedFloorIds: string[]): FloorItem[] {
  return floors
    .filter((f) => !selectedFloorIds.includes(f.id))
    .map((f, i) => ({ ...f, name: `Floor ${i + 1}` }));
}

export function removeFloorByIndexAndRenumber(floors: FloorItem[], floorIdx: number): FloorItem[] {
  return floors
    .filter((_, idx) => idx !== floorIdx)
    .map((f, i) => ({ ...f, name: `Floor ${i + 1}` }));
}

function getFloorNumber(floor: FloorItem | undefined, floorIdx: number): number {
  const extracted = floor ? parseInt(floor.name.replace(/\D/g, ''), 10) : NaN;
  return !isNaN(extracted) && extracted > 0 ? extracted : floorIdx + 1;
}

export function renumberFloorRooms(rooms: RoomItem[], floorNum: number): RoomItem[] {
  return rooms.map((r, idx) => ({
    ...r,
    number: `${floorNum}${(idx + 1).toString().padStart(2, '0')}`,
  }));
}

interface RoomEditorActionsParams {
  floors: FloorItem[];
  setFloors: React.Dispatch<React.SetStateAction<FloorItem[]>>;
  selectedFloorIndex: number;
  roomsCountInput: string;
  setRoomsCountInput: (val: string) => void;
  editingRoom: RoomItem | null;
  setEditingRoom: (room: RoomItem | null) => void;
  roomNumberInput: string;
  setRoomNumberInput: (val: string) => void;
  sharingCountInput: string;
  setSharingCountInput: (val: string) => void;
  acTypeInput: 'AC' | 'Non AC';
  setAcTypeInput: (val: 'AC' | 'Non AC') => void;
  setShowRoomAcDropdown: (val: boolean) => void;
  rentInput: string;
  setRentInput: (val: string) => void;
  selectedRoomIds: string[];
  setSelectedRoomIds: React.Dispatch<React.SetStateAction<string[]>>;
  setIsRoomSelectionMode: (val: boolean) => void;
  setShowBatchSharingModal: (val: boolean) => void;
  batchSharingInput: string;
  setBatchSharingInput: (val: string) => void;
  batchRentInput: string;
  setBatchRentInput: (val: string) => void;
  batchAcType: 'AC' | 'Non AC';
  setBatchAcType: (val: 'AC' | 'Non AC') => void;
  setShowBatchAcDropdown: (val: boolean) => void;
  baseRentVal: number;
  acExtraVal: number;
  getDefaultRentForAc: (isAc: boolean) => number;
  t?: (k: any, p?: Record<string, string | number>) => string;
}

export function createRoomAndBedEditorActions(params: RoomEditorActionsParams) {
  const {
    floors,
    setFloors,
    selectedFloorIndex,
    roomsCountInput,
    setRoomsCountInput,
    editingRoom,
    setEditingRoom,
    roomNumberInput,
    setRoomNumberInput,
    sharingCountInput,
    setSharingCountInput,
    acTypeInput,
    setAcTypeInput,
    setShowRoomAcDropdown,
    rentInput,
    setRentInput,
    selectedRoomIds,
    setSelectedRoomIds,
    setIsRoomSelectionMode,
    setShowBatchSharingModal,
    batchSharingInput,
    setBatchSharingInput,
    batchRentInput,
    setBatchRentInput,
    batchAcType,
    setBatchAcType,
    setShowBatchAcDropdown,
    baseRentVal,
    acExtraVal,
    getDefaultRentForAc,
    t,
  } = params;
  const tr = t || ((k: string, _p?: any) => k);

  const handleAddRoomsToFloor = () => {
    const count = parseInt(roomsCountInput, 10);
    if (isNaN(count) || count <= 0) {
      Alert.alert(tr('invalid_count_title'), tr('enter_valid_rooms_count'));
      return;
    }
    const targetFloor = floors[selectedFloorIndex];
    const extracted = targetFloor ? parseInt(targetFloor.name.replace(/\D/g, ''), 10) : NaN;
    const floorNum = !isNaN(extracted) && extracted > 0 ? extracted : selectedFloorIndex + 1;
    const defaultRent = getDefaultRentForAc(false);
    setFloors((prev) =>
      prev.map((f, idx) => {
        if (idx !== selectedFloorIndex) return f;
        const existingRooms = f.rooms || [];
        const maxOffset = existingRooms.reduce((maxVal, rm) => {
          const parsedNum = parseInt(String(rm.number || '').replace(/\D/g, ''), 10);
          const suffix = !isNaN(parsedNum) ? parsedNum - floorNum * 100 : 0;
          return suffix > 0 && suffix < 100 ? Math.max(maxVal, suffix) : maxVal;
        }, existingRooms.length);
        const newRooms = buildFloorRooms(floorNum, count, defaultRent, maxOffset);
        return { ...f, rooms: [...existingRooms, ...newRooms] };
      })
    );
    setRoomsCountInput('');
  };

  const handleRemoveRoom = (roomId: string) => {
    setFloors((prev) =>
      prev.map((f, idx) => {
        if (idx !== selectedFloorIndex) return f;
        const floorNum = getFloorNumber(f, idx);
        return {
          ...f,
          rooms: renumberFloorRooms(
            f.rooms.filter((r) => r.id !== roomId),
            floorNum
          ),
        };
      })
    );
  };

  const handleOpenRoomSharing = (room: RoomItem) => {
    setEditingRoom(room);
    setRoomNumberInput(room.number);
    const currentNum = parseInt(room.sharing.replace(/\D/g, ''), 10) || 1;
    setSharingCountInput(String(currentNum));
    const isAc = Boolean(room.isAc || room.acType === 'AC');
    setAcTypeInput(isAc ? 'AC' : 'Non AC');
    setShowRoomAcDropdown(false);
    const defaultRent = getDefaultRentForAc(isAc);
    const rRent = Number(room.rent ?? room.price);
    const initialRent = !isNaN(rRent) && rRent > 0 ? rRent : defaultRent;
    setRentInput(initialRent > 0 ? String(initialRent) : '');
  };

  const handleSetAcTypeInput = (val: 'AC' | 'Non AC') => {
    setAcTypeInput(val);
    const isNewAc = val === 'AC';
    const curVal = Number(rentInput) || 0;
    if (isNewAc && (curVal === baseRentVal || curVal === 0) && acExtraVal > 0) {
      setRentInput(String(baseRentVal + acExtraVal));
    } else if (!isNewAc && curVal === baseRentVal + acExtraVal) {
      setRentInput(String(baseRentVal));
    }
  };

  const handleSaveRoomSharing = () => {
    if (!editingRoom) return;
    const finalRoomNumber = roomNumberInput.trim() || editingRoom.number;
    const count = parseInt(sharingCountInput, 10);
    if (isNaN(count) || count <= 0) {
      Alert.alert(tr('invalid_title'), tr('enter_valid_sharing_count'));
      return;
    }
    const updatedSharing = `${count} Sharing`;
    const isAc = acTypeInput === 'AC';
    const defaultRent = getDefaultRentForAc(isAc);
    const parsedRent = Number(rentInput) || defaultRent;
    setFloors((prevFloors) =>
      prevFloors.map((floor, fIdx) => {
        if (fIdx !== selectedFloorIndex) return floor;
        return {
          ...floor,
          rooms: floor.rooms.map((r) =>
            r.id === editingRoom.id
              ? {
                  ...r,
                  number: finalRoomNumber,
                  sharing: updatedSharing,
                  isAc,
                  acType: acTypeInput,
                  rent: parsedRent,
                  price: parsedRent,
                }
              : r
          ),
        };
      })
    );
    setEditingRoom(null);
  };

  const handleLongPressRoom = (roomId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsRoomSelectionMode(true);
    setSelectedRoomIds((prev) => (prev.includes(roomId) ? prev : [...prev, roomId]));
  };

  const handleToggleSelectRoom = (roomId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  };

  const handleCancelRoomSelection = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsRoomSelectionMode(false);
    setSelectedRoomIds([]);
  };

  const handleToggleSelectAllRooms = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const currentRooms = floors[selectedFloorIndex]?.rooms || [];
    if (selectedRoomIds.length === currentRooms.length) {
      setSelectedRoomIds([]);
    } else {
      setSelectedRoomIds(currentRooms.map((r) => r.id));
    }
  };

  const handleDeleteSelectedRooms = () => {
    if (selectedRoomIds.length === 0) return;
    Alert.alert(
      tr('delete_rooms_title'),
      tr('confirm_delete_rooms_msg', { count: String(selectedRoomIds.length) }),
      [
        { text: tr('cancel'), style: 'cancel' },
        {
          text: tr('delete'),
          style: 'destructive',
          onPress: () => {
            setFloors((prev) =>
              prev.map((f, idx) => {
                if (idx !== selectedFloorIndex) return f;
                const floorNum = getFloorNumber(f, idx);
                return {
                  ...f,
                  rooms: renumberFloorRooms(
                    f.rooms.filter((r) => !selectedRoomIds.includes(r.id)),
                    floorNum
                  ),
                };
              })
            );
            setSelectedRoomIds([]);
            setIsRoomSelectionMode(false);
          },
        },
      ]
    );
  };

  const handleOpenBatchSharingModal = () => {
    if (selectedRoomIds.length === 0) {
      Alert.alert(tr('no_selection_title'), tr('select_at_least_one_room'));
      return;
    }
    const currentRooms = floors[selectedFloorIndex]?.rooms || [];
    const firstSelected = currentRooms.find((r) => selectedRoomIds.includes(r.id));
    const firstBeds = parseInt(String(firstSelected?.sharing || '').replace(/\D/g, ''), 10);
    setBatchSharingInput(!isNaN(firstBeds) && firstBeds > 0 ? String(firstBeds) : '1');
    const isAc = Boolean(firstSelected?.isAc || firstSelected?.acType === 'AC');
    const resolvedAcType: 'AC' | 'Non AC' = isAc ? 'AC' : 'Non AC';
    setBatchAcType(resolvedAcType);
    setShowBatchAcDropdown(false);
    const defaultRent = getDefaultRentForAc(isAc);
    const firstRent = Number(firstSelected?.rent ?? firstSelected?.price);
    const initialRent = !isNaN(firstRent) && firstRent > 0 ? firstRent : defaultRent;
    setBatchRentInput(initialRent > 0 ? String(initialRent) : '');
    setShowBatchSharingModal(true);
  };

  const handleSetBatchAcType = (val: 'AC' | 'Non AC') => {
    setBatchAcType(val);
    const isNewAc = val === 'AC';
    const curVal = Number(batchRentInput) || 0;
    if (isNewAc && (curVal === baseRentVal || curVal === 0) && acExtraVal > 0) {
      setBatchRentInput(String(baseRentVal + acExtraVal));
    } else if (!isNewAc && curVal === baseRentVal + acExtraVal) {
      setBatchRentInput(String(baseRentVal));
    }
  };

  const handleApplyBatchSharing = () => {
    const bedCount = parseInt(batchSharingInput, 10);
    if (isNaN(bedCount) || bedCount <= 0) {
      Alert.alert(tr('invalid_title'), tr('enter_valid_beds_count'));
      return;
    }
    const isAc = batchAcType === 'AC';
    const defaultRent = getDefaultRentForAc(isAc);
    const parsedBatchRent = Number(batchRentInput);
    if (batchRentInput.trim() !== '' && (isNaN(parsedBatchRent) || parsedBatchRent < 0)) {
      Alert.alert(tr('invalid_title'), tr('enter_valid_monthly_rent'));
      return;
    }
    const finalRent = batchRentInput.trim() !== '' ? parsedBatchRent : defaultRent;
    setFloors((prevFloors) =>
      prevFloors.map((floor, fIdx) => {
        if (fIdx !== selectedFloorIndex) return floor;
        return {
          ...floor,
          rooms: floor.rooms.map((r) => {
            if (!selectedRoomIds.includes(r.id)) return r;
            return {
              ...r,
              sharing: `${bedCount} Sharing`,
              isAc,
              acType: batchAcType,
              rent: finalRent,
              price: finalRent,
            };
          }),
        };
      })
    );
    setShowBatchSharingModal(false);
    setBatchSharingInput('1');
    setBatchRentInput('');
    setBatchAcType('Non AC');
    setShowBatchAcDropdown(false);
    setIsRoomSelectionMode(false);
    setSelectedRoomIds([]);
  };

  return {
    handleAddRoomsToFloor,
    handleRemoveRoom,
    handleOpenRoomSharing,
    handleSetAcTypeInput,
    handleSaveRoomSharing,
    handleLongPressRoom,
    handleToggleSelectRoom,
    handleCancelRoomSelection,
    handleToggleSelectAllRooms,
    handleDeleteSelectedRooms,
    handleOpenBatchSharingModal,
    handleSetBatchAcType,
    handleApplyBatchSharing,
  };
}
