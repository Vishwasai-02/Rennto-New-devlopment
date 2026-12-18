import React from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { SearchInputField } from '../../../presentation/components/common/SearchInputField';
import { FloorItem, RoomItem } from '../useFloorLayoutEditor';
import { useLanguage } from '../../../utils/LanguageContext';
import { localizeFloorText, localizeSharingText } from '../../../utils/translations/domainLabels';

interface RoomsStageViewProps {
  currentFloor?: FloorItem;
  currentFloorTotalBeds: number;
  isRoomSelectionMode: boolean;
  selectedRoomIds: string[];
  navigateToFloor: () => void;
  smoothClose: () => void;
  handleCancelRoomSelection: () => void;
  roomsCountInput: string;
  setRoomsCountInput: (v: string) => void;
  handleAddRoomsToFloor: () => void;
  handleLongPressRoom: (id: string) => void;
  handleToggleSelectRoom: (id: string) => void;
  handleOpenRoomSharing: (room: RoomItem) => void;
  handleRemoveRoom: (id: string) => void;
  handleToggleSelectAllRooms: () => void;
  handleDeleteSelectedRooms: () => void;
  setShowBatchSharingModal: (v: boolean) => void;
  setEditorStage: (stage: 'floor' | 'rooms') => void;
  cardWidth?: number;
  baseRentVal?: number;
  acExtraVal?: number;
}

export function RoomsStageView({
  currentFloor,
  currentFloorTotalBeds,
  isRoomSelectionMode,
  selectedRoomIds,
  navigateToFloor,
  smoothClose,
  handleCancelRoomSelection,
  roomsCountInput,
  setRoomsCountInput,
  handleAddRoomsToFloor,
  handleLongPressRoom,
  handleToggleSelectRoom,
  handleOpenRoomSharing,
  handleRemoveRoom,
  handleToggleSelectAllRooms,
  handleDeleteSelectedRooms,
  setShowBatchSharingModal,
  setEditorStage,
  cardWidth,
  baseRentVal = 0,
  acExtraVal = 0,
}: RoomsStageViewProps) {
  const { t } = useLanguage();
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={{ flex: 1, minHeight: 0 }}>
        {/* Top bar */}
        <View style={styles.editorTopBar}>
          {isRoomSelectionMode ? (
            <>
              <Text style={styles.editorSectionTitle}>
                {t('rooms_selected_count', { count: String(selectedRoomIds.length) })}
              </Text>
              <Pressable onPress={handleCancelRoomSelection} hitSlop={10} style={{ padding: 4 }}>
                <Text style={styles.selectionCancelText}>{t('cancel')}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Pressable onPress={navigateToFloor} style={styles.floorHeaderBackBtn}>
                  <Ionicons name="arrow-back" size={22} color={colors.purpleLight} />
                </Pressable>
                <Text style={styles.floorHeaderTitle}>{localizeFloorText(currentFloor?.name || t('floor'), t)}</Text>
              </View>
              <Pressable onPress={smoothClose} hitSlop={10} style={{ padding: 4 }}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </Pressable>
            </>
          )}
        </View>

        {/* Subheader */}
        {isRoomSelectionMode ? (
          <View style={styles.selectionInfoBanner}>
            <Ionicons name="bed" size={18} color={colors.purpleLight} style={{ marginRight: 8 }} />
            <Text style={styles.selectionInfoText}>{t('select_rooms_beds_delete')}</Text>
          </View>
        ) : (
          <View style={styles.roomAddRow}>
            <View style={styles.roomInputBox}>
              <SearchInputField
                style={styles.roomInputText}
                placeholder={t('rooms_count_placeholder')}
                placeholderTextColor={colors.textPlaceholder}
                value={roomsCountInput}
                onChangeText={setRoomsCountInput}
                keyboardType="numeric"
                cursorColor={colors.purpleLight}
                selectionColor={colors.purpleLight}
              />
            </View>
            <Pressable onPress={handleAddRoomsToFloor} style={styles.roomAddBtn}>
              <Text style={styles.roomAddBtnText}>{t('add')}</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.roomSummaryBanner}>
          <Text style={styles.roomSummaryText}>
            {t('rooms')}: {currentFloor?.rooms.length || 0} | {t('total_beds')}: {currentFloorTotalBeds}
          </Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" nestedScrollEnabled style={{ flex: 1 }}>
          <View style={styles.roomsGrid}>
            {(currentFloor?.rooms || []).map((room) => {
              const isRoomSelected = selectedRoomIds.includes(room.id);
              return (
                <Pressable
                  key={room.id}
                  delayLongPress={280}
                  onLongPress={() => handleLongPressRoom(room.id)}
                  onPress={() => {
                    if (isRoomSelectionMode) {
                      handleToggleSelectRoom(room.id);
                    } else {
                      handleOpenRoomSharing(room);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.roomCard,
                    cardWidth ? { width: cardWidth } : null,
                    isRoomSelected && styles.roomCardSelected,
                    pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
                  ]}
                >
                  {isRoomSelected && (
                    <View style={styles.roomCheckmarkBadge}>
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    </View>
                  )}
                  {!isRoomSelectionMode && (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRemoveRoom(room.id);
                      }}
                      style={styles.floorDeleteBtn}
                      hitSlop={8}
                    >
                      <Ionicons name="close" size={13} color="#FFFFFF" />
                    </Pressable>
                  )}
                  <Text
                    style={[styles.roomCardNumber, isRoomSelected && styles.roomCardNumberSelected]}
                    numberOfLines={1}
                  >
                    {room.number}
                  </Text>
                  <Text style={styles.roomCardSharing} numberOfLines={1}>
                    {localizeSharingText(room.sharing, t)}
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginTop: 4,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: room.isAc ? '#EFF6FF' : '#F3F4F6',
                    }}
                  >
                    <MaterialCommunityIcons
                      name={room.isAc ? 'air-conditioner' : 'fan'}
                      size={11}
                      color={room.isAc ? '#2563EB' : '#6B7280'}
                      style={{ marginRight: 3 }}
                    />
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '700',
                        color: room.isAc ? '#2563EB' : '#6B7280',
                      }}
                    >
                      {room.isAc ? t('ac_label') : t('non_ac')}
                    </Text>
                  </View>
                  {(() => {
                    const roomRent = Number(room.rent ?? room.price) || (room.isAc ? (baseRentVal || 0) + (acExtraVal || 0) : (baseRentVal || 0));
                    if (roomRent <= 0) return null;
                    return (
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: '#1E1B4B',
                          marginTop: 4,
                        }}
                        numberOfLines={1}
                      >
                        ₹{roomRent.toLocaleString('en-IN')}
                        <Text style={{ fontSize: 9, fontWeight: '600', color: '#64748B' }}>/{t('per_month_short')}</Text>
                      </Text>
                    );
                  })()}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Bottom Actions for Rooms Stage */}
      {isRoomSelectionMode ? (
        <View style={styles.selectionBottomRow}>
          <Pressable onPress={handleToggleSelectAllRooms} style={styles.selectionAllBtn}>
            <Text style={styles.selectionAllText}>{t('all')}</Text>
          </Pressable>
          <Pressable onPress={handleDeleteSelectedRooms} style={styles.selectionDeleteBtn}>
            <Text style={styles.selectionDeleteText}>{t('delete')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (selectedRoomIds.length === 0) {
                Alert.alert(t('no_selection_title'), t('select_at_least_one_room'));
                return;
              }
              setShowBatchSharingModal(true);
            }}
            style={styles.selectionApplyRoomsBtn}
          >
            <Text style={styles.selectionApplyRoomsText}>{t('add_beds')}</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={() => setEditorStage('floor')}
          style={styles.editorBottomDoneBtn}
        >
          <Text style={styles.editorBottomDoneText}>{t('done')}</Text>
        </Pressable>
      )}
    </View>
  );
}
