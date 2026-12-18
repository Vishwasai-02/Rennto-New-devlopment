import { useState, useRef } from 'react';
import { ScrollView, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { FloorData, RoomData } from '../components/FloorCard';
import { generateInitialFloors } from '../data/initialFloors';

/**
 * Custom hook encapsulating floor state, room/bed operations, and synchronized scrolling
 */
export function useFloorManager(snapInterval: number) {
  // Floors state initialized with 20 floors (10 rooms each, 4 beds each)
  const [floors, setFloors] = useState<FloorData[]>(generateInitialFloors);
  const [activeFloorIndex, setActiveFloorIndex] = useState<number>(0);

  // Edit dropdown & modal states
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showRemoveModal, setShowRemoveModal] = useState<boolean>(false);

  // Add floor modal form state
  const [newRoomsCount, setNewRoomsCount] = useState<number>(4);
  const [newBedsCount, setNewBedsCount] = useState<number>(4);

  // Remove floor modal selection
  const [selectedFloorToRemove, setSelectedFloorToRemove] = useState<string>(
    floors[floors.length - 1]?.id || ''
  );

  // Refs for synchronized vertical scrolling
  const floorScrollRef = useRef<any>(null);
  const railScrollRef = useRef<any>(null);

  // Dynamically computed metrics across all floors, rooms and beds
  const totalRooms = floors.reduce((acc, f) => acc + f.rooms.length, 0);
  const totalBeds = floors.reduce(
    (acc, f) => acc + f.rooms.reduce((rAcc, r) => rAcc + r.beds, 0),
    0
  );
  const totalOccupied = floors.reduce(
    (acc, f) => acc + f.rooms.reduce((rAcc, r) => rAcc + r.occupied, 0),
    0
  );

  const nextFloorNumber =
    floors.length > 0 ? Math.max(...floors.map((f) => f.floorNumber)) + 1 : 1;

  // Smoothly scroll to a specific floor index
  const scrollToFloor = (index: number) => {
    setActiveFloorIndex(index);
    floorScrollRef.current?.scrollTo({
      y: index * snapInterval,
      animated: true,
    });
    railScrollRef.current?.scrollTo({
      y: Math.max(0, index * 42 - 120),
      animated: true,
    });
  };

  // Handle floor vertical scroll
  const handleFloorScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const index = Math.round(y / snapInterval);
    if (index >= 0 && index < floors.length && index !== activeFloorIndex) {
      setActiveFloorIndex(index);
      railScrollRef.current?.scrollTo({
        y: Math.max(0, index * 42 - 120),
        animated: true,
      });
    }
  };

  // Add a bed to a specific room
  const handleAddBed = (floorId: string, roomId: string) => {
    setFloors((prevFloors) =>
      prevFloors.map((fl) => {
        if (fl.id !== floorId) return fl;
        return {
          ...fl,
          rooms: fl.rooms.map((rm) => {
            if (rm.id !== roomId) return rm;
            return { ...rm, beds: rm.beds + 1 };
          }),
        };
      })
    );
  };

  // Remove a bed from a specific room
  const handleRemoveBed = (floorId: string, roomId: string) => {
    setFloors((prevFloors) =>
      prevFloors.map((fl) => {
        if (fl.id !== floorId) return fl;
        return {
          ...fl,
          rooms: fl.rooms.map((rm) => {
            if (rm.id !== roomId || rm.beds <= 1) return rm;
            const newBeds = rm.beds - 1;
            return {
              ...rm,
              beds: newBeds,
              occupied: Math.min(rm.occupied, newBeds),
            };
          }),
        };
      })
    );
  };

  // Toggle bed occupancy on tap
  const handleToggleBed = (floorId: string, roomId: string, bedIndex: number) => {
    setFloors((prevFloors) =>
      prevFloors.map((fl) => {
        if (fl.id !== floorId) return fl;
        return {
          ...fl,
          rooms: fl.rooms.map((rm) => {
            if (rm.id !== roomId) return rm;
            const isOccupied = bedIndex < rm.occupied;
            const newOccupied = isOccupied ? rm.occupied - 1 : Math.min(rm.beds, rm.occupied + 1);
            return { ...rm, occupied: newOccupied };
          }),
        };
      })
    );
  };

  // Quick add a room to a specific floor
  const handleAddRoomToFloor = (floorId: string) => {
    setFloors((prevFloors) =>
      prevFloors.map((fl) => {
        if (fl.id !== floorId) return fl;
        const nextR = fl.rooms.length + 1;
        const fNum = fl.floorNumber;
        const roomNum =
          fNum < 10 ? `${fNum}0${nextR}` : `${fNum}${nextR < 10 ? '0' + nextR : nextR}`;
        const newRoom: RoomData = {
          id: `f${fNum}-r${Date.now()}`,
          number: roomNum,
          beds: 4,
          occupied: 0,
        };
        return {
          ...fl,
          rooms: [...fl.rooms, newRoom],
        };
      })
    );
  };

  // Add Floor submission
  const handleAddFloorSubmit = () => {
    const nextNum = nextFloorNumber;
    const newRooms: RoomData[] = [];
    for (let r = 1; r <= newRoomsCount; r++) {
      const roomNum =
        nextNum < 10 ? `${nextNum}0${r}` : `${nextNum}${r < 10 ? '0' + r : r}`;
      newRooms.push({
        id: `f${nextNum}-r${r}`,
        number: roomNum,
        beds: newBedsCount,
        occupied: 0,
      });
    }

    const newFloor: FloorData = {
      id: `floor-${nextNum}`,
      floorNumber: nextNum,
      label: `F${nextNum}`,
      rooms: newRooms,
    };

    const updated = [...floors, newFloor];
    setFloors(updated);
    setShowAddModal(false);
    setNewRoomsCount(4);
    setNewBedsCount(4);

    setTimeout(() => {
      scrollToFloor(updated.length - 1);
    }, 150);
  };

  // Remove Floor submission
  const handleRemoveFloorSubmit = () => {
    if (floors.length <= 1) {
      setShowRemoveModal(false);
      return;
    }
    const updated = floors.filter((f) => f.id !== selectedFloorToRemove);
    setFloors(updated);
    setShowRemoveModal(false);
    const newIdx = Math.min(activeFloorIndex, updated.length - 1);
    setActiveFloorIndex(newIdx);
    setSelectedFloorToRemove(updated[newIdx]?.id || updated[0]?.id);
  };

  // Open remove floor modal with appropriate initial selection
  const handleOpenRemoveModal = () => {
    setDropdownOpen(false);
    setSelectedFloorToRemove(
      floors[activeFloorIndex]?.id || floors[floors.length - 1]?.id
    );
    setShowRemoveModal(true);
  };

  return {
    floors,
    setFloors,
    activeFloorIndex,
    setActiveFloorIndex,
    dropdownOpen,
    setDropdownOpen,
    showAddModal,
    setShowAddModal,
    showRemoveModal,
    setShowRemoveModal,
    newRoomsCount,
    setNewRoomsCount,
    newBedsCount,
    setNewBedsCount,
    selectedFloorToRemove,
    setSelectedFloorToRemove,
    floorScrollRef,
    railScrollRef,
    totalRooms,
    totalBeds,
    totalOccupied,
    nextFloorNumber,
    scrollToFloor,
    handleFloorScroll,
    handleAddBed,
    handleRemoveBed,
    handleToggleBed,
    handleAddRoomToFloor,
    handleAddFloorSubmit,
    handleRemoveFloorSubmit,
    handleOpenRemoveModal,
  };
}
