import { useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { Floor, Room, FilterMode, ViewMode, OwnerNavTabKey, Tenant } from '../domain/building.types';
import { useBuilding } from '../../../../../context/BuildingContext';
import { getRoomBedState } from '../../../../../context/building/floorOperations';
import { useLanguage } from '../../../../../utils/LanguageContext';

export function useBuildingManager() {
  const { t } = useLanguage();
  const {
    property,
    floors,
    activeFloorIndex,
    setActiveFloorIndex,
    totalRooms,
    totalBeds,
    occupiedBeds,
    vacantBeds,
    allTenants,
    isLoading,
    refreshBuildingData,
    resetBuildingData,
    setOwnerData,
    addFloor,
    removeFloor,
    addRoom,
    removeRoom,
    addBed,
    removeBed,
    setRoomBeds,
    saveTenant: contextSaveTenant,
    deleteTenant: contextDeleteTenant,
    blockTenant: contextBlockTenant,
    unblockTenant: contextUnblockTenant,
    blockedTenants,
    isTenantBlocked,
  } = useBuilding();

  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('floor');
  const [activeNav, setActiveNav] = useState<OwnerNavTabKey>('Home');

  // Modal States
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedFloor, setSelectedFloor] = useState<Floor | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [tenantsListModalVisible, setTenantsListModalVisible] = useState(false);
  const [activeRoomTenants, setActiveRoomTenants] = useState<Tenant[]>([]);

  // Active Floor & Filtered Floors
  const currentFloor = floors[activeFloorIndex] || floors[0];

  const filteredFloors = useMemo(() => {
    if (filterMode === 'all') return floors;
    return floors.map((floor: Floor) => ({
      ...floor,
      rooms: floor.rooms.filter((room: Room) => {
        const isOccupied = room.tenants.length > 0;
        return filterMode === 'occupied' ? isOccupied : !isOccupied;
      }),
    }));
  }, [floors, filterMode]);

  // Handlers
  const handleSelectFloor = (index: number) => {
    setActiveFloorIndex(index);
  };

  const handleToggleFilter = (mode: FilterMode) => {
    setFilterMode(mode);
  };

  const handleOpenAddTenant = (floor: Floor, roomId: string) => {
    const liveFloor = floors.find((f) => f.id === floor.id) || floor;
    const targetRoom = liveFloor.rooms.find((r) => r.id === roomId);
    const bedState = getRoomBedState(targetRoom);

    if (targetRoom && bedState.isRoomFull) {
      Alert.alert(
        t('room_full'),
        t('room_full_occupied_msg', {
          room: String(targetRoom.label || targetRoom.roomNo),
          count: String(bedState.totalBeds),
          unit: bedState.totalBeds === 1 ? t('bed_singular') : t('beds_word'),
        })
      );
      return;
    }

    setSelectedFloor(liveFloor);
    setSelectedRoomId(roomId);
    setModalVisible(true);
  };

  const handleOpenTenantsList = (tenants: Tenant[], floor?: Floor, roomId?: string) => {
    if (floor) setSelectedFloor(floor);
    if (roomId) setSelectedRoomId(roomId);
    setActiveRoomTenants(tenants);
    setTenantsListModalVisible(true);
  };

  const handleSaveTenant = (
    newTenant: Omit<Tenant, 'id'>,
    targetFloorId?: string,
    targetRoomId?: string
  ) => {
    const fId = targetFloorId || selectedFloor?.id;
    const rId = targetRoomId || selectedRoomId;
    if (fId && rId) {
      const saved = contextSaveTenant(fId, rId, newTenant);
      if (saved) {
        setModalVisible(false);
      }
    }
  };

  const handleDeleteTenant = (tenantId: string) => {
    contextDeleteTenant(tenantId);
    setTenantsListModalVisible(false);
  };

  const handleBlockTenant = (tenantName: string, tenantId?: string) => {
    contextBlockTenant(tenantName, tenantId);
    setTenantsListModalVisible(false);
  };

  const handleUnblockTenant = (tenantName: string) => {
    contextUnblockTenant(tenantName);
  };

  return {
    property,
    floors,
    filteredFloors,
    activeFloorIndex,
    currentFloor,
    filterMode,
    viewMode,
    activeNav,
    totalRooms,
    totalBeds,
    occupiedBeds,
    vacantBeds,
    allTenants,
    isLoading,
    refreshBuildingData,
    resetBuildingData,
    setOwnerData,
    modalVisible,
    selectedFloor,
    selectedRoomId,
    tenantsListModalVisible,
    activeRoomTenants,
    setActiveNav,
    setViewMode,
    setModalVisible,
    setTenantsListModalVisible,
    handleSelectFloor,
    handleToggleFilter,
    handleOpenAddTenant,
    handleOpenTenantsList,
    handleSaveTenant,
    handleDeleteTenant,
    handleBlockTenant,
    handleUnblockTenant,
    blockedTenants,
    isTenantBlocked,
    addFloor,
    removeFloor,
    addRoom,
    removeRoom,
    addBed,
    removeBed,
    setRoomBeds,
  };
}

export default useBuildingManager;
