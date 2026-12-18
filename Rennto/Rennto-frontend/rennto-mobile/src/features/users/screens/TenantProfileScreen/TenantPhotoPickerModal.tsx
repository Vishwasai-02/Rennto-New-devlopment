import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import styles from './TenantProfileModals.styles';

export interface TenantPhotoPickerModalProps {
  visible: boolean;
  onClose: () => void;
  t: (key: string) => string;
  hasProfileImage: boolean;
  onTakePhoto: () => void;
  onPickGallery: () => void;
  onRemovePhoto: () => void;
}

export const TenantPhotoPickerModal: React.FC<TenantPhotoPickerModalProps> = ({
  visible,
  onClose,
  t,
  hasProfileImage,
  onTakePhoto,
  onPickGallery,
  onRemovePhoto,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onClose}
  >
    <TouchableOpacity
      style={styles.photoPickerBackdrop}
      activeOpacity={1}
      onPress={onClose}
    >
      <View style={styles.photoPickerCard}>
        <View style={styles.photoPickerHandle} />
        <Text style={styles.photoPickerTitle}>
          {t('set_profile_photo') || 'Set Profile Photo'}
        </Text>
        <Text style={styles.photoPickerSubtitle}>
          {t('set_photo_sub') || 'Take a fresh picture or select from your photo library'}
        </Text>

        <View style={styles.photoPickerButtons}>
          <TouchableOpacity
            style={styles.photoOptionBtn}
            activeOpacity={0.75}
            onPress={onTakePhoto}
          >
            <View style={[styles.photoOptionIconWrap, { backgroundColor: '#F3E8FF' }]}>
              <Feather name="camera" size={20} color="#6D28D9" />
            </View>
            <View style={styles.photoOptionTextWrap}>
              <Text style={styles.photoOptionTitle}>{t('take_photo') || 'Take Photo'}</Text>
              <Text style={styles.photoOptionSub}>
                {t('use_device_camera') || 'Use device camera'}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.photoOptionBtn}
            activeOpacity={0.75}
            onPress={onPickGallery}
          >
            <View style={[styles.photoOptionIconWrap, { backgroundColor: '#EFF6FF' }]}>
              <Feather name="image" size={20} color="#2563EB" />
            </View>
            <View style={styles.photoOptionTextWrap}>
              <Text style={styles.photoOptionTitle}>
                {t('choose_gallery') || 'Choose from Gallery'}
              </Text>
              <Text style={styles.photoOptionSub}>
                {t('select_from_photos') || 'Select from your photos'}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="#94A3B8" />
          </TouchableOpacity>

          {hasProfileImage && (
            <TouchableOpacity
              style={styles.photoOptionBtn}
              activeOpacity={0.75}
              onPress={onRemovePhoto}
            >
              <View style={[styles.photoOptionIconWrap, { backgroundColor: '#FEE2E2' }]}>
                <Feather name="trash-2" size={20} color="#EF4444" />
              </View>
              <View style={styles.photoOptionTextWrap}>
                <Text style={[styles.photoOptionTitle, { color: '#EF4444' }]}>
                  {t('remove_photo') || 'Remove Photo'}
                </Text>
                <Text style={styles.photoOptionSub}>
                  {t('revert_default_avatar') || 'Revert to default avatar'}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.photoCancelBtn} onPress={onClose}>
          <Text style={styles.photoCancelText}>{t('cancel') || 'Cancel'}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  </Modal>
);
