import React from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { styles, colors } from './RegisterScreen.styles';
import { RoomItem } from './FloorLayoutEditorModal';
import { SearchInputField } from '../../presentation/components/common/SearchInputField';
import { RoomAcDropdown } from './components/RoomAcDropdown';
import { useLanguage } from '../../utils/LanguageContext';

export interface RoomEditModalProps {
  editingRoom: RoomItem | null;
  roomNumberInput: string;
  setRoomNumberInput: (val: string) => void;
  sharingCountInput: string;
  setSharingCountInput: (val: string) => void;
  rentInput: string;
  setRentInput: (val: string) => void;
  acTypeInput: 'AC' | 'Non AC';
  setAcTypeInput: (val: 'AC' | 'Non AC') => void;
  showAcDropdown: boolean;
  setShowAcDropdown: (val: boolean | ((prev: boolean) => boolean)) => void;
  onCancel: () => void;
  onSave: () => void;
}

export function RoomEditModal({
  editingRoom,
  roomNumberInput,
  setRoomNumberInput,
  sharingCountInput,
  setSharingCountInput,
  rentInput,
  setRentInput,
  acTypeInput,
  setAcTypeInput,
  showAcDropdown,
  setShowAcDropdown,
  onCancel,
  onSave,
}: RoomEditModalProps) {
  const { t } = useLanguage();
  return (
    <Modal visible={editingRoom !== null} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={styles.dialogBackdrop} onPress={onCancel}>
        <Pressable style={styles.sharingModalCard} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.sharingModalTitle}>{t('edit_room_title', { room: editingRoom?.number || '' })}</Text>
          <Text style={styles.sharingInputLabel}>{t('room_number_label')}</Text>
          <View style={[styles.sharingInputBox, { marginBottom: 14 }]}>
            <SearchInputField
              style={styles.sharingInputText}
              value={roomNumberInput}
              onChangeText={setRoomNumberInput}
              placeholder={`${t('eg_prefix')} 101`}
              placeholderTextColor={colors.textPlaceholder}
              cursorColor={colors.purpleLight}
              selectionColor={colors.purpleLight}
            />
          </View>
          <Text style={styles.sharingInputLabel}>{t('enter_number_of_sharing')}</Text>
          <View style={[styles.sharingInputBox, { marginBottom: 14 }]}>
            <SearchInputField
              style={styles.sharingInputText}
              value={sharingCountInput}
              onChangeText={setSharingCountInput}
              keyboardType="numeric"
              cursorColor={colors.purpleLight}
              selectionColor={colors.purpleLight}
            />
          </View>

          <Text style={styles.sharingInputLabel}>{t('monthly_rent_rupee')}</Text>
          <View style={styles.sharingInputBox}>
            <SearchInputField
              style={styles.sharingInputText}
              value={rentInput}
              onChangeText={setRentInput}
              keyboardType="numeric"
              placeholder={`${t('eg_prefix')} 6000`}
              placeholderTextColor={colors.textPlaceholder}
              cursorColor={colors.purpleLight}
              selectionColor={colors.purpleLight}
            />
          </View>

          {/* AC / Non-AC Dropdown */}
          <RoomAcDropdown
            value={acTypeInput}
            onChange={setAcTypeInput}
            isOpen={showAcDropdown}
            onToggle={() => setShowAcDropdown((prev) => !prev)}
          />

          <View style={styles.sharingBtnRow}>
            <Pressable onPress={onCancel} style={styles.sharingCancelBtn}>
              <Text style={styles.sharingCancelText}>{t('cancel')}</Text>
            </Pressable>
            <Pressable onPress={onSave} style={styles.sharingSaveBtn}>
              <Text style={styles.sharingSaveText}>{t('save')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default RoomEditModal;
