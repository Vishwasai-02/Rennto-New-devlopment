import React from 'react';
import { View, Text, Pressable, Modal, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { useLanguage } from '../../../utils/LanguageContext';
import { localizePropertyCategory } from '../../../utils/translations/domainLabels';
import {
  LocalityPreset,
  ID_PROOF_TYPES,
  STAY_TYPES,
  LOCKED_STAY_TYPES,
  CATEGORY_MAP,
} from './registerOwnerConstants';

interface RegisterOwnerModalsProps {
  // Dropdown modal
  modalType: 'id' | 'stay' | 'category' | null;
  setModalType: (val: 'id' | 'stay' | 'category' | null) => void;
  selectedIdType: string;
  setSelectedIdType: (val: string) => void;
  setIdNumber: (val: string) => void;
  selectedStayType: string;
  setSelectedStayType: (val: string) => void;
  stayCategory: string;
  setStayCategory: (val: string) => void;

  // Upload modal
  uploadModalTarget: 'cover' | 'gallery' | null;
  setUploadModalTarget: (val: 'cover' | 'gallery' | null) => void;
  onPickMedia: (isCamera: boolean) => void;

  // Optional legacy props
  isMapModalOpen?: boolean;
  setIsMapModalOpen?: (val: boolean) => void;
  selectedMapPlace?: LocalityPreset;
  setSelectedMapPlace?: (val: LocalityPreset) => void;
  onConfirmMapLocation?: () => void;
}

export function RegisterOwnerModals({
  modalType,
  setModalType,
  selectedIdType,
  setSelectedIdType,
  setIdNumber,
  selectedStayType,
  setSelectedStayType,
  stayCategory,
  setStayCategory,
  uploadModalTarget,
  setUploadModalTarget,
  onPickMedia,
}: RegisterOwnerModalsProps) {
  const { t } = useLanguage();
  const localizeOption = (opt: string) => {
    if (opt === 'Aadhaar Card') return t('aadhaar_card');
    if (opt === 'PAN Card') return t('pan_card');
    if (opt === 'Voter ID') return t('voter_id');
    if (opt === 'Hostel') return t('hostel_type');
    if (opt === 'Apartment') return t('apartment');
    if (opt === 'Commercial Space') return t('commercial_space');
    return localizePropertyCategory(opt, t);
  };
  return (
    <>
      {/* Dropdown Modal for ID, Stay, or Category */}
      <Modal visible={modalType !== null} transparent animationType="fade" onRequestClose={() => setModalType(null)} statusBarTranslucent>
        <Pressable style={styles.modalOverlay} onPress={() => setModalType(null)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalType === 'id' ? t('select_id_proof_type') : modalType === 'stay' ? t('select_stay_type') : t('select_category')}
              </Text>
              <Pressable onPress={() => setModalType(null)}>
                <Ionicons name="close-circle-outline" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {(modalType === 'id'
                ? ID_PROOF_TYPES
                : modalType === 'stay'
                  ? STAY_TYPES
                  : (CATEGORY_MAP[selectedStayType] || ['Boys', 'Girls', 'Co-ed'])
              ).map((opt) => {
                const isLocked = modalType === 'stay' && LOCKED_STAY_TYPES.includes(opt);
                const isSel =
                  !isLocked &&
                  (modalType === 'id'
                    ? selectedIdType === opt
                    : modalType === 'stay'
                      ? selectedStayType === opt
                      : stayCategory === opt);
                return (
                  <Pressable
                    key={opt}
                    disabled={isLocked}
                    onPress={() => {
                      if (isLocked) return;
                      if (modalType === 'id') { setSelectedIdType(opt); setIdNumber(''); }
                      else if (modalType === 'stay') {
                        setSelectedStayType(opt);
                        setStayCategory(CATEGORY_MAP[opt]?.[0] || 'Boys');
                      } else setStayCategory(opt);
                      setModalType(null);
                    }}
                    style={[
                      styles.modalOption,
                      isSel && styles.modalOptionSelected,
                      isLocked && styles.modalOptionLocked,
                    ]}
                  >
                    <View style={styles.modalOptionLabelRow}>
                      <Text
                        style={[
                          styles.modalOptionText,
                          isSel && styles.modalOptionTextSelected,
                          isLocked && styles.modalOptionTextLocked,
                        ]}
                      >
                        {localizeOption(opt)}
                      </Text>
                      {isLocked ? (
                        <View style={styles.modalLockedBadge}>
                          <Text style={styles.modalLockedBadgeText}>{t('coming_soon')}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Ionicons
                      name={
                        isLocked
                          ? 'lock-closed'
                          : isSel
                            ? 'checkmark-circle'
                            : 'ellipse-outline'
                      }
                      size={20}
                      color={
                        isLocked
                          ? colors.textMuted
                          : isSel
                            ? colors.purplePrimary
                            : colors.borderInactive
                      }
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Upload Sheet Modal */}
      <Modal visible={uploadModalTarget !== null} transparent animationType="fade" onRequestClose={() => setUploadModalTarget(null)} statusBarTranslucent>
        <Pressable style={styles.modalOverlay} onPress={() => setUploadModalTarget(null)}>
          <Pressable style={styles.uploadModalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.uploadModalHandle} />
            <View style={styles.uploadModalHeader}>
              <Pressable onPress={() => setUploadModalTarget(null)}>
                <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
              </Pressable>
              <Text style={styles.uploadModalTitle}>{t('upload_image')}</Text>
              <Pressable onPress={() => setUploadModalTarget(null)}>
                <Text style={styles.uploadCancelText}>{t('cancel')}</Text>
              </Pressable>
            </View>
            <View style={styles.uploadCenterIconBadge}>
              <MaterialCommunityIcons name="image-plus" size={28} color={colors.purpleLight} />
            </View>
            <Text style={styles.uploadModalSubtitle}>{t('choose_option_upload_image')}</Text>

            <Pressable onPress={() => onPickMedia(true)} style={styles.uploadOptionCard}>
              <View style={styles.uploadOptionIconBox}>
                <Ionicons name="camera-outline" size={22} color={colors.purpleLight} />
              </View>
              <View style={styles.uploadOptionTextGroup}>
                <Text style={styles.uploadOptionTitle}>{t('take_photo')}</Text>
                <Text style={styles.uploadOptionSubtitle}>{t('open_camera_take_new_photo')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.purplePrimary} />
            </Pressable>

            <Pressable onPress={() => onPickMedia(false)} style={styles.uploadOptionCard}>
              <View style={styles.uploadOptionIconBox}>
                <Ionicons name="images-outline" size={22} color={colors.purpleLight} />
              </View>
              <View style={styles.uploadOptionTextGroup}>
                <Text style={styles.uploadOptionTitle}>
                  {uploadModalTarget === 'gallery' ? t('choose_multiple_photos') : t('choose_from_gallery')}
                </Text>
                <Text style={styles.uploadOptionSubtitle}>
                  {uploadModalTarget === 'gallery'
                    ? t('select_multiple_photos_device')
                    : t('select_image_device')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.purplePrimary} />
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

