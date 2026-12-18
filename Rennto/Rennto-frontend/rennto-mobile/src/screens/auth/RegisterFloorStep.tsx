import React, { useState } from 'react';
import { View, Text, Pressable, Modal, ActivityIndicator } from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from './RegisterScreen.styles';
import { FloorLayoutEditorModal, FloorItem, RoomItem } from './FloorLayoutEditorModal';
import { useLanguage } from '../../utils/LanguageContext';

export { FloorItem, RoomItem };

export interface RegisterFloorStepProps {
  floors: FloorItem[];
  setFloors: React.Dispatch<React.SetStateAction<FloorItem[]>>;
  totalFloorsInput?: string;
  setTotalFloorsInput?: (val: string) => void;
  onSubmitSuccess: () => void;
  showConfirmModal: boolean;
  setShowConfirmModal: (val: boolean) => void;
  isLayoutEditorVisible: boolean;
  setIsLayoutEditorVisible: (val: boolean) => void;
  isSubmitting?: boolean;
  basicRent?: string;
  acExtraCharge?: string;
}

export function RegisterFloorStep({
  floors,
  setFloors,
  totalFloorsInput: _t,
  setTotalFloorsInput,
  onSubmitSuccess,
  showConfirmModal,
  setShowConfirmModal,
  isLayoutEditorVisible,
  setIsLayoutEditorVisible,
  isSubmitting = false,
  basicRent = '',
  acExtraCharge = '',
}: RegisterFloorStepProps) {
  const { t } = useLanguage();
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const totalRoomsCount = floors.reduce((acc, f) => acc + f.rooms.length, 0);

  return (
    <>
      {/* Layout Configuration Overview Card */}
      <View style={styles.layoutConfigCard}>
        <View style={styles.layoutCenterIcon}>
          <MaterialCommunityIcons name="office-building" size={30} color={colors.purpleLight} />
        </View>
        <Text style={styles.layoutFloorsTitle}>{floors.length} {t('floors_label')}</Text>
        <Text style={styles.layoutRoomsSubtitle}>{totalRoomsCount} {t('rooms_total_label')}</Text>
        <Text style={styles.layoutHeading}>{t('configure_building_layout')}</Text>
        <Text style={styles.layoutDesc}>{t('configure_building_layout_desc')}</Text>
        <Pressable onPress={() => setIsLayoutEditorVisible(true)} style={styles.openLayoutBtn}>
          <Text style={styles.openLayoutBtnText}>{t('open_layout_editor')}</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Summary Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statIconBox}>
            <Ionicons name="layers-outline" size={20} color={colors.purpleLight} />
          </View>
          <View>
            <Text style={styles.statValue}>{floors.length}</Text>
            <Text style={styles.statLabel}>{t('floors_label')}</Text>
          </View>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconBox}>
            <FontAwesome5 name="bed" size={16} color={colors.purpleLight} />
          </View>
          <View>
            <Text style={styles.statValue}>{totalRoomsCount}</Text>
            <Text style={styles.statLabel}>{t('rooms')}</Text>
          </View>
        </View>
      </View>

      {/* Floor Layout Editor Bottom Sheet Modal */}
      <FloorLayoutEditorModal
        visible={isLayoutEditorVisible}
        onClose={() => setIsLayoutEditorVisible(false)}
        floors={floors}
        setFloors={setFloors}
        setTotalFloorsInput={setTotalFloorsInput}
        basicRent={basicRent}
        acExtraCharge={acExtraCharge}
      />

      {/* Confirm Registration Dialog */}
      <Modal visible={showConfirmModal} transparent animationType="fade" onRequestClose={() => setShowConfirmModal(false)} statusBarTranslucent>
        <Pressable style={styles.dialogBackdrop} onPress={() => setShowConfirmModal(false)}>
          <Pressable style={styles.dialogCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.dialogTitle}>{t('confirm_registration')}</Text>
            <Text style={styles.dialogBodyText}>
              {t('confirm_registration_desc')}
            </Text>
            <View style={styles.dialogActionsRow}>
              <Pressable onPress={() => setShowConfirmModal(false)}>
                <Text style={styles.dialogBtnTextCancel}>{t('cancel_caps')}</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setShowConfirmModal(false);
                  setTimeout(() => setShowSuccessModal(true), 150);
                }}
              >
                <Text style={styles.dialogBtnTextSubmit}>{t('submit_caps')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Success Dialog */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isSubmitting) setShowSuccessModal(false);
        }}
        statusBarTranslucent
      >
        <Pressable
          style={styles.dialogBackdrop}
          onPress={() => {
            if (!isSubmitting) setShowSuccessModal(false);
          }}
        >
          <Pressable style={styles.dialogCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.dialogTitle}>{t('success')}</Text>
            <Text style={styles.dialogBodyText}>{t('registration_successful')}</Text>
            <View style={styles.dialogActionsRow}>
              <Pressable
                disabled={isSubmitting}
                onPress={() => {
                  setShowSuccessModal(false);
                  onSubmitSuccess();
                }}
                style={{ padding: 6, minWidth: 60, alignItems: 'center', justifyContent: 'center' }}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={colors.purplePrimary} />
                ) : (
                  <Text style={styles.dialogBtnTextSubmit}>{t('ok')}</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
