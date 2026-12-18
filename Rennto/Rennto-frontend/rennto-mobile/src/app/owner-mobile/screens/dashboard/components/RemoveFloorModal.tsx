import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText } from '../../../../../utils/translations/domainLabels';

interface RemoveFloorModalProps {
  visible?: boolean;
  floor?: any;
  onClose?: () => void;
  onConfirm?: (floorId: string) => void;
}

export const RemoveFloorModal: React.FC<RemoveFloorModalProps> = ({
  visible = false,
  floor = null,
  onClose,
  onConfirm,
}) => {
  const { t } = useLanguage();
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('remove_floor_title')}</Text>
          <Text style={styles.subtitle}>
            {t('remove_floor_confirm', {
              floor: floor?.label ? localizeFloorText(floor.label, t) : t('this_floor'),
            })}
          </Text>

          <View style={styles.btnRow}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>{t('cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onConfirm && floor && onConfirm(floor.id)}
              style={styles.confirmBtn}
            >
              <Text style={styles.confirmText}>{t('remove_action')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 360,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 20,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 13,
  },
  confirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});

export default RemoveFloorModal;
