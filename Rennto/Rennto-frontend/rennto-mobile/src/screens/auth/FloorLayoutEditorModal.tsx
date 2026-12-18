import React, { useState, useEffect, useRef } from 'react';
import { View, Pressable, Modal, useWindowDimensions, Platform, UIManager, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from './RegisterScreen.styles';
import { ApplyRoomsModal } from './ApplyRoomsModal';
import { RoomEditModal } from './RoomEditModal';
import { BatchSharingModal } from './BatchSharingModal';
import { useFloorLayoutEditor } from './useFloorLayoutEditor';
import { FloorsStageView } from './components/FloorsStageView';
import { RoomsStageView } from './components/RoomsStageView';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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

export interface FloorLayoutEditorModalProps {
  visible: boolean;
  onClose: () => void;
  floors: FloorItem[];
  setFloors: React.Dispatch<React.SetStateAction<FloorItem[]>>;
  setTotalFloorsInput?: (val: string) => void;
  basicRent?: string | number;
  acExtraCharge?: string | number;
}

export function FloorLayoutEditorModal({
  visible,
  onClose,
  floors,
  setFloors,
  setTotalFloorsInput,
  basicRent,
  acExtraCharge,
}: FloorLayoutEditorModalProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(Math.max(windowWidth - 40, 280));
  const GAP = 10;
  const effectiveWidth = containerWidth > 0 ? containerWidth : Math.max(windowWidth - 40, 280);
  const cardWidth = Math.floor((effectiveWidth - GAP * 2) / 3);

  const [modalRendered, setModalRendered] = useState(visible);
  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setModalRendered(true);
      Animated.timing(animValue, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(animValue, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setModalRendered(false);
      });
    }
  }, [visible]);

  const smoothClose = () => {
    Animated.timing(animValue, {
      toValue: 0,
      duration: 240,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      handleClose();
    });
  };

  const {
    selectedFloorIndex,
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
    handleSetAcTypeInput,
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
    handleSetBatchAcType,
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
    handleAddRoomsToFloor,
    handleRemoveRoom,
    handleOpenRoomSharing,
    handleSaveRoomSharing,
    handleLongPressRoom,
    handleToggleSelectRoom,
    handleCancelRoomSelection,
    handleToggleSelectAllRooms,
    handleDeleteSelectedRooms,
    handleOpenBatchSharingModal,
    handleApplyBatchSharing,
  } = useFloorLayoutEditor({
    floors,
    setFloors,
    setTotalFloorsInput,
    onClose,
    basicRent,
    acExtraCharge,
  });

  const currentFloor = floors[selectedFloorIndex] || floors[0];
  const currentFloorTotalBeds = currentFloor
    ? currentFloor.rooms.reduce((acc, r) => acc + (parseInt(r.sharing.replace(/\D/g, ''), 10) || 1), 0)
    : 0;

  const singleSelectedFloor = selectedFloorIds.length === 1 ? floors.find((f) => f.id === selectedFloorIds[0]) : null;

  return (
    <Modal visible={modalRendered} transparent animationType="none" onRequestClose={smoothClose} statusBarTranslucent>
      <Animated.View
        style={[
          styles.modalOverlay,
          {
            opacity: animValue.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            }),
          },
        ]}
      >
        <Pressable style={{ flex: 1, justifyContent: 'flex-end' }} onPress={smoothClose}>
          <AnimatedPressable
            style={[
              styles.layoutEditorSheet,
              {
                paddingBottom: Math.max(insets.bottom + 22, 34),
                transform: [
                  {
                    translateY: animValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: [500, 0],
                    }),
                  },
                ],
              },
            ]}
            onPress={(e) => e.stopPropagation()}
            onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width - 40)}
          >
            <View style={styles.uploadModalHandle} />

            {editorStage === 'floor' ? (
              <FloorsStageView
                floors={floors}
                selectedFloorIndex={selectedFloorIndex}
                isSelectionMode={isSelectionMode}
                selectedFloorIds={selectedFloorIds}
                floorsCountInput={floorsCountInput}
                setFloorsCountInput={setFloorsCountInput}
                handleAddFloorsByCount={handleAddFloorsByCount}
                handleAddNewFloorInEditor={handleAddNewFloorInEditor}
                handleCancelSelection={handleCancelSelection}
                handleToggleSelectFloor={handleToggleSelectFloor}
                handleLongPressFloor={handleLongPressFloor}
                handleRemoveFloor={handleRemoveFloor}
                handleToggleSelectAll={handleToggleSelectAll}
                handleDeleteSelectedFloors={handleDeleteSelectedFloors}
                handleOpenApplyRoomsModal={handleOpenApplyRoomsModal}
                navigateToRooms={navigateToRooms}
                smoothClose={smoothClose}
                cardWidth={cardWidth}
              />
            ) : (
              <RoomsStageView
                currentFloor={currentFloor}
                currentFloorTotalBeds={currentFloorTotalBeds}
                isRoomSelectionMode={isRoomSelectionMode}
                selectedRoomIds={selectedRoomIds}
                navigateToFloor={navigateToFloor}
                smoothClose={smoothClose}
                handleCancelRoomSelection={handleCancelRoomSelection}
                roomsCountInput={roomsCountInput}
                setRoomsCountInput={setRoomsCountInput}
                handleAddRoomsToFloor={handleAddRoomsToFloor}
                handleLongPressRoom={handleLongPressRoom}
                handleToggleSelectRoom={handleToggleSelectRoom}
                handleOpenRoomSharing={handleOpenRoomSharing}
                handleRemoveRoom={handleRemoveRoom}
                handleToggleSelectAllRooms={handleToggleSelectAllRooms}
                handleDeleteSelectedRooms={handleDeleteSelectedRooms}
                setShowBatchSharingModal={() => handleOpenBatchSharingModal()}
                setEditorStage={setEditorStage}
                cardWidth={cardWidth}
                baseRentVal={baseRentVal}
                acExtraVal={acExtraVal}
              />
            )}
          </AnimatedPressable>
        </Pressable>
      </Animated.View>

      {/* Room Details Modal */}
      <RoomEditModal
        editingRoom={editingRoom}
        roomNumberInput={roomNumberInput}
        setRoomNumberInput={setRoomNumberInput}
        sharingCountInput={sharingCountInput}
        setSharingCountInput={setSharingCountInput}
        rentInput={rentInput}
        setRentInput={setRentInput}
        acTypeInput={acTypeInput}
        setAcTypeInput={handleSetAcTypeInput}
        showAcDropdown={showRoomAcDropdown}
        setShowAcDropdown={setShowRoomAcDropdown}
        onCancel={() => setEditingRoom(null)}
        onSave={handleSaveRoomSharing}
      />

      {/* Apply Rooms Modal Dialog */}
      <ApplyRoomsModal
        visible={showApplyRoomsModal}
        selectedCount={selectedFloorIds.length}
        targetFloorName={singleSelectedFloor?.name}
        roomsPerFloorInput={roomsPerFloorInput}
        setRoomsPerFloorInput={setRoomsPerFloorInput}
        onCancel={() => setShowApplyRoomsModal(false)}
        onApply={handleApplyRoomsToSelected}
      />

      {/* Batch Sharing / Set Beds Modal */}
      <BatchSharingModal
        visible={showBatchSharingModal}
        selectedRoomCount={selectedRoomIds.length}
        batchSharingInput={batchSharingInput}
        setBatchSharingInput={setBatchSharingInput}
        batchRentInput={batchRentInput}
        setBatchRentInput={setBatchRentInput}
        batchAcType={batchAcType}
        setBatchAcType={handleSetBatchAcType}
        showBatchAcDropdown={showBatchAcDropdown}
        setShowBatchAcDropdown={setShowBatchAcDropdown}
        onCancel={() => setShowBatchSharingModal(false)}
        onApply={handleApplyBatchSharing}
      />
    </Modal>
  );
}

export default FloorLayoutEditorModal;
