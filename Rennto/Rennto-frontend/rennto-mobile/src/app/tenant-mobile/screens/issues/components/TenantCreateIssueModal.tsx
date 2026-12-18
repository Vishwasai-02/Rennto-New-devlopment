import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Keyboard,
  Alert,
  Image,
  ScrollView,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { compressImageTo100KB } from '../../../../../utils/imageCompressor';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeIssueCategory,
  localizeIssueSeverity,
} from '../../../../../utils/translations/domainLabels';
import { IssueItem, IssueSeverity } from '../domain/issues.types';
import styles from '../TenantIssuesScreen.styles';

interface TenantCreateIssueModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (issue: IssueItem) => void;
}

const CATEGORIES = ['Water', 'Bed', 'Plumbing', 'Electrical', 'Appliance', 'Carpentry', 'Cleaning', 'WiFi', 'Other'];
const SEVERITIES: IssueSeverity[] = ['High', 'Medium', 'Low'];

export const TenantCreateIssueModal: React.FC<TenantCreateIssueModalProps> = ({
  visible,
  onClose,
  onSubmit,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<any>(null);
  const descriptionYRef = useRef(0);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Water');
  const [newSeverity, setNewSeverity] = useState<IssueSeverity>('Medium');
  const [newDescription, setNewDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  // Take photo directly using the device camera and compress in-place with utils/imageCompressor
  const handleTakePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('camera_permission_required'),
          t('camera_permission_issue_msg')
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setIsCompressing(true);
        try {
          const compressed = await compressImageTo100KB(result.assets[0].uri);
          setImageUri(compressed);
        } catch {
          setImageUri(result.assets[0].uri);
        } finally {
          setIsCompressing(false);
        }
      }
    } catch {
      setIsCompressing(false);
      Alert.alert(t('camera_error'), t('could_not_open_camera'));
    }
  };

  // Select photo from media library / gallery and compress in-place with utils/imageCompressor
  const handlePickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('gallery_permission_required'),
          t('gallery_permission_issue_msg')
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setIsCompressing(true);
        try {
          const compressed = await compressImageTo100KB(result.assets[0].uri);
          setImageUri(compressed);
        } catch {
          setImageUri(result.assets[0].uri);
        } finally {
          setIsCompressing(false);
        }
      }
    } catch {
      setIsCompressing(false);
      Alert.alert(t('gallery_error'), t('could_not_access_library'));
    }
  };

  const handleCreateIssue = () => {
    if (!newTitle.trim()) {
      Alert.alert(t('required_title'), t('please_enter_issue_title'));
      return;
    }

    const newIssue: IssueItem = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      category: newCategory,
      severity: newSeverity,
      status: 'Open',
      createdAt: t('just_now'),
      description: newDescription.trim() || undefined,
      imageUri: imageUri || undefined,
    };

    onSubmit(newIssue);
    setNewTitle('');
    setNewDescription('');
    setImageUri(null);
    onClose();
  };

  const handleModalClose = () => {
    Keyboard.dismiss();
    setNewTitle('');
    setNewDescription('');
    setImageUri(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      transparent={false}
      onRequestClose={handleModalClose}
    >
      <View style={styles.fullScreenContainer}>
        <View
          style={[
            styles.fullScreenHeader,
            { paddingTop: Platform.OS === 'ios' ? Math.max(insets.top, 14) : 16 },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: '#EDE9FE',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="construct-outline" size={17} color="#6D28D9" />
            </View>
            <Text style={styles.modalTitle}>{t('report_new_issue')}</Text>
          </View>
          <TouchableOpacity
            onPress={handleModalClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="x" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            ref={scrollViewRef}
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={[
              styles.fullScreenScrollContent,
              { paddingBottom: Math.max(insets.bottom, 24) + 16 },
            ]}
          >
            {/* Issue Title Input */}
            <Text style={styles.inputLabel}>{t('issue_title_req')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t('issue_title_placeholder')}
              placeholderTextColor="#94A3B8"
              value={newTitle}
              onChangeText={setNewTitle}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollTo({ y: 0, animated: true });
                }, 100);
              }}
            />

            {/* Category Selection */}
            <Text style={styles.inputLabel}>{t('category_label')}</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, newCategory === cat && styles.chipActive]}
                  onPress={() => setNewCategory(cat)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      newCategory === cat && styles.chipTextActive,
                    ]}
                  >
                    {localizeIssueCategory(cat, t)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Severity Selection */}
            <Text style={styles.inputLabel}>{t('severity_level')}</Text>
            <View style={styles.chipRow}>
              {SEVERITIES.map((sev) => (
                <TouchableOpacity
                  key={sev}
                  style={[styles.chip, newSeverity === sev && styles.chipActive]}
                  onPress={() => setNewSeverity(sev)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      newSeverity === sev && styles.chipTextActive,
                    ]}
                  >
                    {localizeIssueSeverity(sev, t)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Description Input */}
            <View
              onLayout={(e) => {
                descriptionYRef.current = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.inputLabel}>{t('description_optional')}</Text>
              <TextInput
                style={[styles.modalInput, styles.modalTextArea]}
                placeholder={t('issue_desc_placeholder')}
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                value={newDescription}
                onChangeText={setNewDescription}
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollTo({
                      y: Math.max(0, descriptionYRef.current - 12),
                      animated: true,
                    });
                  }, 150);
                }}
              />
            </View>

            {/* Camera & Gallery Attachment with in-place imageCompressor */}
            <View style={styles.attachSection}>
              {imageUri ? (
                <View style={styles.photoPreviewContainer}>
                  <Image
                    source={{ uri: imageUri }}
                    style={styles.photoPreviewThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.photoPreviewFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Ionicons name="checkmark-circle" size={15} color="#059669" />
                      <Text style={styles.photoAttachedText}>{t('photo_attached_compressed')}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.photoRemoveBtn}
                      onPress={() => setImageUri(null)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash-outline" size={13} color="#DC2626" />
                      <Text style={styles.photoRemoveText}>{t('remove_action')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.attachButtonsRow}>
                  <TouchableOpacity
                    style={styles.attachBtn}
                    activeOpacity={0.8}
                    onPress={handleTakePhoto}
                    disabled={isCompressing}
                  >
                    {isCompressing ? (
                      <ActivityIndicator size="small" color="#6D28D9" />
                    ) : (
                      <>
                        <Ionicons name="camera" size={18} color="#6D28D9" />
                        <Text style={styles.attachBtnText}>{t('take_photo')}</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.attachBtn, styles.attachBtnSecondary]}
                    activeOpacity={0.8}
                    onPress={handlePickFromGallery}
                    disabled={isCompressing}
                  >
                    {isCompressing ? (
                      <ActivityIndicator size="small" color="#475569" />
                    ) : (
                      <>
                        <Ionicons name="images-outline" size={18} color="#475569" />
                        <Text style={[styles.attachBtnText, styles.attachBtnTextSecondary]}>
                          {t('from_gallery')}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={handleCreateIssue}
              activeOpacity={0.88}
            >
              <Text style={styles.modalSubmitBtnText}>{t('submit_issue')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};
