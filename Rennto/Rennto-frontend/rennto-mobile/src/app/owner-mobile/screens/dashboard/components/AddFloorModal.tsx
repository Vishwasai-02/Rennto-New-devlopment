import React from 'react';
import { View, Text, Modal, Pressable } from 'react-native';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { styles } from '../css/OwnerDashboard.styles';

interface AddFloorModalProps {
  visible: boolean;
  onClose: () => void;
  nextFloorNumber: number;
  newRoomsCount: number;
  newBedsCount: number;
  onRoomsCountChange: React.Dispatch<React.SetStateAction<number>>;
  onBedsCountChange: React.Dispatch<React.SetStateAction<number>>;
  onSubmit: () => void;
}

export const AddFloorModal: React.FC<AddFloorModalProps> = ({
  visible,
  onClose,
  nextFloorNumber,
  newRoomsCount,
  newBedsCount,
  onRoomsCountChange,
  onBedsCountChange,
  onSubmit,
}) => {
  const { t } = useLanguage();
  // Generated room numbers for the add floor preview
  const generatedRoomNumbers: string[] = [];
  for (let r = 1; r <= newRoomsCount; r++) {
    const num =
      nextFloorNumber < 10
        ? `${nextFloorNumber}0${r}`
        : `${nextFloorNumber}${r < 10 ? '0' + r : r}`;
    generatedRoomNumbers.push(num);
  }

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>{t('add_new_floor')}</Text>
              <Text style={styles.modalSubtitle}>
                {t('will_be_added_as_floor', { num: String(nextFloorNumber) })}
              </Text>
            </View>
          </View>

          {/* HOW MANY ROOMS COUNTER */}
          <View style={styles.counterRow}>
            <View style={styles.counterLabelWrap}>
              <Text style={styles.counterLabel}>{t('how_many_rooms_q')}</Text>
              <Text style={styles.counterSub}>
                {t('num_rooms_on_floor', { num: String(nextFloorNumber) })}
              </Text>
            </View>
            <View style={styles.counterControls}>
              <Pressable
                style={styles.counterButton}
                onPress={() => onRoomsCountChange((prev) => Math.max(1, prev - 1))}
              >
                <Text style={styles.counterButtonText}>−</Text>
              </Pressable>
              <Text style={styles.counterValueText}>{newRoomsCount}</Text>
              <Pressable
                style={styles.counterButton}
                onPress={() => onRoomsCountChange((prev) => Math.min(12, prev + 1))}
              >
                <Text style={styles.counterButtonText}>+</Text>
              </Pressable>
            </View>
          </View>

          {/* HOW MANY BEDS COUNTER */}
          <View style={styles.counterRow}>
            <View style={styles.counterLabelWrap}>
              <Text style={styles.counterLabel}>{t('how_many_beds_room_q')}</Text>
              <Text style={styles.counterSub}>{t('bed_capacity_per_room')}</Text>
            </View>
            <View style={styles.counterControls}>
              <Pressable
                style={styles.counterButton}
                onPress={() => onBedsCountChange((prev) => Math.max(1, prev - 1))}
              >
                <Text style={styles.counterButtonText}>−</Text>
              </Pressable>
              <Text style={styles.counterValueText}>{newBedsCount}</Text>
              <Pressable
                style={styles.counterButton}
                onPress={() => onBedsCountChange((prev) => Math.min(8, prev + 1))}
              >
                <Text style={styles.counterButtonText}>+</Text>
              </Pressable>
            </View>
          </View>

          {/* DETAILS SUMMARY */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>{t('floor_details_summary')}</Text>
            <Text style={styles.summaryText}>
              {`• ${t('floor')}: ${t('floor')} ${nextFloorNumber} (F${nextFloorNumber})\n`}
              {`• ${t('rooms_label')}: ${t('rooms_count_list', { count: String(newRoomsCount), list: generatedRoomNumbers.join(', ') })}\n`}
              {`• ${t('beds_per_room_label')}: ${t('beds_count_label', { count: String(newBedsCount) })}\n`}
              {`• ${t('total_new_capacity')}: ${t('beds_count_label', { count: String(newRoomsCount * newBedsCount) })}`}
            </Text>
          </View>

          {/* ACTION BUTTONS */}
          <View style={styles.modalActions}>
            <Pressable style={styles.modalCancelButton} onPress={onClose}>
              <Text style={styles.modalCancelText}>{t('cancel')}</Text>
            </Pressable>

            <Pressable style={styles.modalSubmitButton} onPress={onSubmit}>
              <Text style={styles.modalSubmitText}>{t('add_floor')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default AddFloorModal;
