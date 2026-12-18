import React from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { styles, colors } from './RegisterScreen.styles';
import { SearchInputField } from '../../presentation/components/common/SearchInputField';
import { RoomAcDropdown } from './components/RoomAcDropdown';
import { useLanguage } from '../../utils/LanguageContext';

export interface BatchSharingModalProps {
  visible: boolean;
  selectedRoomCount: number;
  batchSharingInput: string;
  setBatchSharingInput: (val: string) => void;
  batchRentInput: string;
  setBatchRentInput: (val: string) => void;
  batchAcType: 'AC' | 'Non AC';
  setBatchAcType: (val: 'AC' | 'Non AC') => void;
  showBatchAcDropdown: boolean;
  setShowBatchAcDropdown: (val: boolean | ((prev: boolean) => boolean)) => void;
  onCancel: () => void;
  onApply: () => void;
}

export function BatchSharingModal({
  visible,
  selectedRoomCount,
  batchSharingInput,
  setBatchSharingInput,
  batchRentInput,
  setBatchRentInput,
  batchAcType,
  setBatchAcType,
  showBatchAcDropdown,
  setShowBatchAcDropdown,
  onCancel,
  onApply,
}: BatchSharingModalProps) {
  const { t } = useLanguage();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable style={styles.dialogBackdrop} onPress={onCancel}>
        <Pressable style={styles.sharingModalCard} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.sharingModalTitle}>
            {t('set_beds_for_rooms', {
              count: String(selectedRoomCount),
              unit: selectedRoomCount === 1 ? t('room') : t('rooms'),
            })}
          </Text>
          <Text style={styles.sharingInputLabel}>{t('enter_beds_per_room')}</Text>
          <View style={[styles.sharingInputBox, { marginBottom: 14 }]}>
            <SearchInputField
              style={styles.sharingInputText}
              value={batchSharingInput}
              onChangeText={setBatchSharingInput}
              keyboardType="numeric"
              placeholder={`${t('eg_prefix')} 2`}
              placeholderTextColor={colors.textPlaceholder}
              cursorColor={colors.purpleLight}
              selectionColor={colors.purpleLight}
              autoFocus
            />
          </View>

          <Text style={styles.sharingInputLabel}>{t('monthly_rent_rupee')}</Text>
          <View style={styles.sharingInputBox}>
            <SearchInputField
              style={styles.sharingInputText}
              value={batchRentInput}
              onChangeText={setBatchRentInput}
              keyboardType="numeric"
              placeholder={`${t('eg_prefix')} 6000`}
              placeholderTextColor={colors.textPlaceholder}
              cursorColor={colors.purpleLight}
              selectionColor={colors.purpleLight}
            />
          </View>

          {/* AC / Non-AC Dropdown */}
          <RoomAcDropdown
            value={batchAcType}
            onChange={setBatchAcType}
            isOpen={showBatchAcDropdown}
            onToggle={() => setShowBatchAcDropdown((prev) => !prev)}
          />

          <View style={styles.sharingBtnRow}>
            <Pressable onPress={onCancel} style={styles.sharingCancelBtn}>
              <Text style={styles.sharingCancelText}>{t('cancel')}</Text>
            </Pressable>
            <Pressable onPress={onApply} style={styles.sharingSaveBtn}>
              <Text style={styles.sharingSaveText}>{t('set_beds_btn')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default BatchSharingModal;

