import React from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { styles, colors } from './RegisterScreen.styles';
import { SearchInputField } from '../../presentation/components/common/SearchInputField';
import { useLanguage } from '../../utils/LanguageContext';
import { localizeFloorText } from '../../utils/translations/domainLabels';

export interface ApplyRoomsModalProps {
  visible: boolean;
  selectedCount: number;
  targetFloorName?: string;
  roomsPerFloorInput: string;
  setRoomsPerFloorInput: (val: string) => void;
  onCancel: () => void;
  onApply: () => void;
}

export function ApplyRoomsModal({
  visible,
  selectedCount,
  targetFloorName,
  roomsPerFloorInput,
  setRoomsPerFloorInput,
  onCancel,
  onApply,
}: ApplyRoomsModalProps) {
  const { t } = useLanguage();
  const modalTitle =
    selectedCount === 1 && targetFloorName
      ? t('add_rooms_for_floor_name', { floor: localizeFloorText(targetFloorName, t) })
      : t('add_rooms_for_floors_count', {
          count: String(selectedCount),
          unit: selectedCount === 1 ? t('floor') : t('floors_label'),
        });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable style={styles.dialogBackdrop} onPress={onCancel}>
        <Pressable style={styles.applyRoomsCard} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.applyRoomsTitle}>{modalTitle}</Text>

          <View style={styles.applyRoomsInputBox}>
            <SearchInputField
              style={styles.applyRoomsInput}
              placeholder={t('rooms_per_floor')}
              placeholderTextColor={colors.textPlaceholder}
              value={roomsPerFloorInput}
              onChangeText={setRoomsPerFloorInput}
              keyboardType="numeric"
              cursorColor={colors.purpleLight}
              selectionColor={colors.purpleLight}
              autoFocus
            />
          </View>

          <View style={styles.applyRoomsBtnRow}>
            <Pressable onPress={onCancel} style={styles.applyRoomsCancelBtn}>
              <Text style={styles.applyRoomsCancelText}>{t('cancel')}</Text>
            </Pressable>
            <Pressable onPress={onApply} style={styles.applyRoomsSubmitBtn}>
              <Text style={styles.applyRoomsSubmitText}>{t('apply_btn')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
