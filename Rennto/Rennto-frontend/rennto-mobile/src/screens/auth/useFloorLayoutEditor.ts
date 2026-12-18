import { useState } from 'react';
import { Alert, LayoutAnimation } from 'react-native';
import {
  FloorItem,
  RoomItem,
  applyRoomsToSelectedFloors,
  buildFloorsToAdd,
  createRoomAndBedEditorActions,
  removeFloorByIndexAndRenumber,
  removeFloorsAndRenumber,
} from './floorLayoutActions';
import { useLanguage } from '../../utils/LanguageContext';

export type { RoomItem, FloorItem };

interface UseFloorLayoutEditorProps {
  floors: FloorItem[];
  setFloors: React.Dispatch<React.SetStateAction<FloorItem[]>>;
  setTotalFloorsInput?: (val: string) => void;
  onClose: () => void;
  basicRent?: string | number;
  acExtraCharge?: string | number;
}

export function useFloorLayoutEditor({
  floors,
  setFloors,
  setTotalFloorsInput,
  onClose,
  basicRent,
  acExtraCharge,
}: UseFloorLayoutEditorProps) {
  const { t } = useLanguage();
  const [selectedFloorIndex, setSelectedFloorIndex] = useState(0);
  const [floorsCountInput, setFloorsCountInput] = useState('');
  const [roomsCountInput, setRoomsCountInput] = useState('');
  const [editorStage, setEditorStage] = useState<'floor' | 'rooms'>('floor');
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [sharingCountInput, setSharingCountInput] = useState('1');
  const [roomNumberInput, setRoomNumberInput] = useState('');
  const [rentInput, setRentInput] = useState('');
  const [acTypeInput, setAcTypeInput] = useState<'AC' | 'Non AC'>('Non AC');
  const [showRoomAcDropdown, setShowRoomAcDropdown] = useState(false);

  const baseRentVal = Number(basicRent) || 0;
  const acExtraVal = Number(acExtraCharge) || 0;
  const getDefaultRentForAc = (isAc: boolean) => (isAc ? baseRentVal + acExtraVal : baseRentVal);

  // Floor multi-selection state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedFloorIds, setSelectedFloorIds] = useState<string[]>([]);
  const [showApplyRoomsModal, setShowApplyRoomsModal] = useState(false);
  const [roomsPerFloorInput, setRoomsPerFloorInput] = useState('');

  // Room / Bed multi-selection state
  const [isRoomSelectionMode, setIsRoomSelectionMode] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [showBatchSharingModal, setShowBatchSharingModal] = useState(false);
  const [batchSharingInput, setBatchSharingInput] = useState('1');
  const [batchRentInput, setBatchRentInput] = useState('');
  const [batchAcType, setBatchAcType] = useState<'AC' | 'Non AC'>('Non AC');
  const [showBatchAcDropdown, setShowBatchAcDropdown] = useState(false);

  const navigateToRooms = (idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedFloorIndex(idx);
    setEditorStage('rooms');
  };

  const navigateToFloor = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setEditorStage('floor');
  };

  const handleClose = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsSelectionMode(false);
    setSelectedFloorIds([]);
    setIsRoomSelectionMode(false);
    setSelectedRoomIds([]);
    onClose();
  };

  const handleLongPressFloor = (floorId: string, idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsSelectionMode(true);
    setSelectedFloorIndex(idx);
    setSelectedFloorIds((prev) => (prev.includes(floorId) ? prev : [...prev, floorId]));
  };

  const handleToggleSelectFloor = (floorId: string, idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedFloorIndex(idx);
    setSelectedFloorIds((prev) =>
      prev.includes(floorId) ? prev.filter((id) => id !== floorId) : [...prev, floorId]
    );
  };

  const handleCancelSelection = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsSelectionMode(false);
    setSelectedFloorIds([]);
  };

  const handleToggleSelectAll = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (selectedFloorIds.length === floors.length) {
      setSelectedFloorIds([]);
    } else {
      setSelectedFloorIds(floors.map((f) => f.id));
    }
  };

  const handleDeleteSelectedFloors = () => {
    if (selectedFloorIds.length === 0) return;
    Alert.alert(
      t('delete_floors_title'),
      t('confirm_delete_floors_msg', { count: String(selectedFloorIds.length) }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: () => {
            const updated = removeFloorsAndRenumber(floors, selectedFloorIds);
            setFloors(updated);
            setSelectedFloorIds([]);
            setIsSelectionMode(false);
            setSelectedFloorIndex(0);
            setTotalFloorsInput?.(String(updated.length));
          },
        },
      ]
    );
  };

  const handleOpenApplyRoomsModal = () => {
    if (selectedFloorIds.length === 0) {
      Alert.alert(t('no_selection_title'), t('select_at_least_one_floor'));
      return;
    }
    setRoomsPerFloorInput('');
    setShowApplyRoomsModal(true);
  };

  const handleApplyRoomsToSelected = () => {
    const count = parseInt(roomsPerFloorInput, 10);
    if (isNaN(count) || count <= 0) {
      Alert.alert(t('invalid_count_title'), t('enter_valid_rooms_per_floor'));
      return;
    }
    const defaultRent = getDefaultRentForAc(false);
    setFloors((prevFloors) =>
      applyRoomsToSelectedFloors(prevFloors, selectedFloorIds, count, defaultRent)
    );
    setShowApplyRoomsModal(false);
    setRoomsPerFloorInput('');
    setIsSelectionMode(false);
    setSelectedFloorIds([]);
  };

  const handleAddFloorsByCount = () => {
    const count = parseInt(floorsCountInput, 10);
    if (isNaN(count) || count <= 0) {
      Alert.alert(t('invalid_count_title'), t('enter_valid_floors_count'));
      return;
    }
    const newFloors = buildFloorsToAdd(floors.length, count);
    const updated = [...floors, ...newFloors];
    setFloors(updated);
    setTotalFloorsInput?.(String(updated.length));
    setFloorsCountInput('');
  };

  const handleAddNewFloorInEditor = () => {
    const nextIndex = floors.length + 1;
    const newFloor: FloorItem = { id: `f${nextIndex}`, name: `Floor ${nextIndex}`, rooms: [] };
    setFloors((prev) => [...prev, newFloor]);
    setSelectedFloorIndex(floors.length);
    setTotalFloorsInput?.(String(nextIndex));
  };

  const handleRemoveFloor = (floorIdx: number) => {
    const updated = removeFloorByIndexAndRenumber(floors, floorIdx);
    setFloors(updated);
    setSelectedFloorIndex((prev) => (prev >= updated.length ? Math.max(0, updated.length - 1) : prev));
    setTotalFloorsInput?.(String(updated.length));
  };

  const roomActions = createRoomAndBedEditorActions({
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
  });

  return {
    selectedFloorIndex,
    setSelectedFloorIndex,
    floorsCountInput,
    setFloorsCountInput,
    roomsCountInput,
    setRoomsCountInput,
    editorStage,
    setEditorStage,
    editingRoom,
    setEditingRoom,
    sharingCountInput,
    setSharingCountInput,
    roomNumberInput,
    setRoomNumberInput,
    rentInput,
    setRentInput,
    baseRentVal,
    acExtraVal,
    isSelectionMode,
    selectedFloorIds,
    showApplyRoomsModal,
    setShowApplyRoomsModal,
    roomsPerFloorInput,
    setRoomsPerFloorInput,
    isRoomSelectionMode,
    selectedRoomIds,
    showBatchSharingModal,
    setShowBatchSharingModal,
    batchSharingInput,
    setBatchSharingInput,
    batchRentInput,
    setBatchRentInput,
    batchAcType,
    setBatchAcType,
    showBatchAcDropdown,
    setShowBatchAcDropdown,
    acTypeInput,
    setAcTypeInput,
    showRoomAcDropdown,
    setShowRoomAcDropdown,
    navigateToRooms,
    navigateToFloor,
    handleClose,
    handleLongPressFloor,
    handleToggleSelectFloor,
    handleCancelSelection,
    handleToggleSelectAll,
    handleDeleteSelectedFloors,
    handleOpenApplyRoomsModal,
    handleApplyRoomsToSelected,
    handleAddFloorsByCount,
    handleAddNewFloorInEditor,
    handleRemoveFloor,
    ...roomActions,
  };
}
