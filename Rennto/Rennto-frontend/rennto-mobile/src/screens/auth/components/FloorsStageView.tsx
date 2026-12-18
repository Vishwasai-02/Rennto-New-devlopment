import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { SearchInputField } from '../../../presentation/components/common/SearchInputField';
import { FloorItem } from '../useFloorLayoutEditor';
import { useLanguage } from '../../../utils/LanguageContext';
import { localizeFloorText } from '../../../utils/translations/domainLabels';

export interface FloorsStageViewProps {
  floors: FloorItem[];
  selectedFloorIndex: number;
  isSelectionMode: boolean;
  selectedFloorIds: string[];
  floorsCountInput: string;
  setFloorsCountInput: (val: string) => void;
  handleAddFloorsByCount: () => void;
  handleAddNewFloorInEditor: () => void;
  handleCancelSelection: () => void;
  handleToggleSelectFloor: (floorId: string, idx: number) => void;
  handleLongPressFloor: (floorId: string, idx: number) => void;
  handleRemoveFloor: (idx: number) => void;
  handleToggleSelectAll: () => void;
  handleDeleteSelectedFloors: () => void;
  handleOpenApplyRoomsModal: () => void;
  navigateToRooms: (idx: number) => void;
  smoothClose: () => void;
  cardWidth?: number;
}

export function FloorsStageView({
  floors,
  selectedFloorIndex,
  isSelectionMode,
  selectedFloorIds,
  floorsCountInput,
  setFloorsCountInput,
  handleAddFloorsByCount,
  handleAddNewFloorInEditor,
  handleCancelSelection,
  handleToggleSelectFloor,
  handleLongPressFloor,
  handleRemoveFloor,
  handleToggleSelectAll,
  handleDeleteSelectedFloors,
  handleOpenApplyRoomsModal,
  navigateToRooms,
  smoothClose,
  cardWidth,
}: FloorsStageViewProps) {
  const { t } = useLanguage();
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={{ flex: 1, minHeight: 0 }}>
        {/* Fixed-Height Title Row */}
        <View style={styles.editorTopBar}>
          <Text style={styles.editorSectionTitle}>
            {isSelectionMode ? t('floors_selected_count', { count: String(selectedFloorIds.length) }) : t('select_a_floor')}
          </Text>
          {isSelectionMode ? (
            <Pressable onPress={handleCancelSelection} hitSlop={10} style={{ padding: 4 }}>
              <Text style={styles.selectionCancelText}>{t('cancel')}</Text>
            </Pressable>
          ) : (
            <Pressable onPress={smoothClose} hitSlop={10} style={{ padding: 4 }}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Fixed-Height Subheader Row */}
        {isSelectionMode ? (
          <View style={styles.selectionInfoBanner}>
            <Ionicons name="checkmark-circle" size={18} color={colors.purpleLight} style={{ marginRight: 8 }} />
            <Text style={styles.selectionInfoText}>{t('select_floors_apply_delete')}</Text>
          </View>
        ) : (
          <View style={styles.roomAddRow}>
            <View style={styles.roomInputBox}>
              <SearchInputField
                style={styles.roomInputText}
                placeholder={t('floors_count_placeholder')}
                placeholderTextColor={colors.textPlaceholder}
                value={floorsCountInput}
                onChangeText={setFloorsCountInput}
                keyboardType="numeric"
                cursorColor={colors.purpleLight}
                selectionColor={colors.purpleLight}
              />
            </View>
            <Pressable onPress={handleAddFloorsByCount} style={styles.roomAddBtn}>
              <Text style={styles.roomAddBtnText}>{t('add')}</Text>
            </Pressable>
          </View>
        )}

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" nestedScrollEnabled style={{ flex: 1 }}>
          {floors.length === 0 ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 36 }}>
              <MaterialCommunityIcons name="office-building-plus" size={44} color={colors.purpleLight} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 10 }}>{t('zero_floors_added')}</Text>
              <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 4, textAlign: 'center' }}>
                {t('tap_add_floor_hint')}
              </Text>
            </View>
          ) : (
            <View style={styles.floorsGrid}>
              {floors.map((floor, idx) => {
                const isSelected = selectedFloorIds.includes(floor.id);
                return (
                  <Pressable
                    key={floor.id}
                    delayLongPress={280}
                    onLongPress={() => handleLongPressFloor(floor.id, idx)}
                    onPress={() => {
                      if (isSelectionMode) {
                        handleToggleSelectFloor(floor.id, idx);
                      } else {
                        navigateToRooms(idx);
                      }
                    }}
                    style={({ pressed }) => [
                      styles.floorSelectCard,
                      cardWidth ? { width: cardWidth } : null,
                      isSelected && styles.floorSelectCardSelected,
                      !isSelectionMode && selectedFloorIndex === idx && styles.floorSelectCardActive,
                      pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
                    ]}
                  >
                    {isSelected && (
                      <View style={styles.floorCheckmarkBadge}>
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      </View>
                    )}
                    {!isSelectionMode && (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handleRemoveFloor(idx);
                        }}
                        style={styles.floorDeleteBtn}
                        hitSlop={8}
                      >
                        <Ionicons name="close" size={13} color="#FFFFFF" />
                      </Pressable>
                    )}
                    <Text
                      style={[styles.floorSelectTitle, isSelected && styles.floorSelectTitleSelected]}
                      numberOfLines={1}
                    >
                      {localizeFloorText(floor.name, t)}
                    </Text>
                    <Text style={styles.floorSelectSubtitle} numberOfLines={1}>
                      {floor.rooms.length} {t('rooms')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>

      {/* Bottom Buttons Row: Selection Actions or Floor Actions */}
      {isSelectionMode ? (
        <View style={styles.selectionBottomRow}>
          <Pressable onPress={handleToggleSelectAll} style={styles.selectionAllBtn}>
            <Text style={styles.selectionAllText}>{t('all')}</Text>
          </Pressable>
          <Pressable onPress={handleDeleteSelectedFloors} style={styles.selectionDeleteBtn}>
            <Text style={styles.selectionDeleteText}>{t('delete')}</Text>
          </Pressable>
          <Pressable onPress={handleOpenApplyRoomsModal} style={styles.selectionApplyRoomsBtn}>
            <Text style={styles.selectionApplyRoomsText}>{t('apply_rooms')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.editorTopBtnRow}>
          <Pressable onPress={handleAddNewFloorInEditor} style={styles.editorAddFloorBtn}>
            <Text style={styles.editorBtnText}>{t('plus_add_floor')}</Text>
          </Pressable>
          <Pressable onPress={smoothClose} style={styles.editorDoneTopBtn}>
            <Text style={styles.editorBtnText}>{t('done')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default FloorsStageView;

