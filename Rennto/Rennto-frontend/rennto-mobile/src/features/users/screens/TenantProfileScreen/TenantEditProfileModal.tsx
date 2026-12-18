import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  TextInput,
  Keyboard,
  Platform,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLanguage } from '../../../../utils/LanguageContext';
import { styles } from './TenantEditProfileModal.styles';
import { TenantEditProfileFormFields } from './TenantEditProfileFormFields';
import { useEditProfileModalScroll } from './useEditProfileModalScroll';
import {
  sanitizeEmergencyContactInput,
  validateEmergencyContact,
  getEmergencyContactLiveFeedback,
  computeModalKeyboardOverlap,
} from './tenantProfileValidation';

export {
  sanitizeEmergencyContactInput,
  validateEmergencyContact,
  getEmergencyContactLiveFeedback,
  computeModalKeyboardOverlap,
};

export interface TenantEditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  userName?: string;
  userPhone?: string;
  emergencyContact?: string;
  gender?: string;
  permanentAddress?: string;
  occupation?: string;
  aadhaarNumber?: string;
  isSavingProfile: boolean;
  handleSaveProfile: (payload: {
    fullName: string;
    emergencyContact: string;
    gender: string;
    permanentAddress: string;
    occupation: string;
    aadhaarNumber: string;
  }) => void;
}

export const TenantEditProfileModal: React.FC<TenantEditProfileModalProps> = ({
  visible,
  onClose,
  userName = '',
  userPhone = '',
  emergencyContact = '',
  gender = '',
  permanentAddress = '',
  occupation = '',
  aadhaarNumber = '',
  isSavingProfile,
  handleSaveProfile,
}) => {
  const { t } = useLanguage();
  const emergencyInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const occupationInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const addressInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const aadhaarInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [wasVisible, setWasVisible] = useState(false);
  const [nameInput, setNameInput] = useState(userName);
  const [nameError, setNameError] = useState('');
  const [emergencyInput, setEmergencyInput] = useState(() =>
    sanitizeEmergencyContactInput(emergencyContact)
  );
  const [emergencyError, setEmergencyError] = useState('');
  const [emergencyTouched, setEmergencyTouched] = useState(false);
  const [genderInput, setGenderInput] = useState(gender);
  const [addressInput, setAddressInput] = useState(permanentAddress);
  const [occupationInput, setOccupationInput] = useState(occupation);
  const [aadhaarInput, setAadhaarInput] = useState(aadhaarNumber);

  // Sync fresh props right as modal opens without triggering extra effect renders
  if (visible && !wasVisible) {
    setWasVisible(true);
    setNameInput(userName);
    setNameError('');
    setEmergencyInput(sanitizeEmergencyContactInput(emergencyContact));
    setEmergencyError('');
    setEmergencyTouched(false);
    setGenderInput(gender);
    setAddressInput(permanentAddress);
    setOccupationInput(occupation);
    setAadhaarInput(aadhaarNumber);
  } else if (!visible && wasVisible) {
    setWasVisible(false);
  }

  const {
    scrollViewRef,
    activeKeyboardHeight,
    remainingKeyboardOverlap,
    availableSheetMaxHeight,
    sheetBottomPadding,
    scrollToField,
    handleInputFocus,
    handleModalClose,
    dismissBeforeSave,
    handleFieldLayout,
    handleOverlayLayout,
    handleScrollViewLayout,
    handleAddressContentSizeChange,
    handleScrollBeginDrag,
    handleScrollEndDrag,
    handleScroll,
  } = useEditProfileModalScroll(visible, onClose);

  const onSave = () => {
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setNameError(t('full_name_required'));
      scrollToField('fullName', 40);
      Alert.alert(t('required_field'), t('please_enter_full_name'));
      return;
    }

    setEmergencyTouched(true);
    const emergencyResult = validateEmergencyContact(emergencyInput, userPhone);
    if (!emergencyResult.isValid) {
      setEmergencyError(emergencyResult.error);
      scrollToField('emergencyContact', 40);
      Alert.alert(t('invalid_emergency_contact'), emergencyResult.error);
      return;
    }

    const cleanAadhaar = aadhaarInput.trim().replace(/\D/g, '');
    if (cleanAadhaar && cleanAadhaar.length !== 12) {
      scrollToField('aadhaarNumber', 40);
      Alert.alert(t('invalid_aadhaar_title'), t('aadhaar_12_digits_error'));
      return;
    }

    dismissBeforeSave();
    handleSaveProfile({
      fullName: trimmedName,
      emergencyContact: emergencyResult.cleaned,
      gender: genderInput.trim(),
      permanentAddress: addressInput.trim(),
      occupation: occupationInput.trim(),
      aadhaarNumber: cleanAadhaar || aadhaarInput.trim(),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleModalClose}>
      <View style={styles.overlay} onLayout={handleOverlayLayout}>
        <TouchableWithoutFeedback
          onPress={() => (activeKeyboardHeight > 0 ? Keyboard.dismiss() : handleModalClose())}
          accessible={false}
        >
          <View style={styles.backdropSpacer} />
        </TouchableWithoutFeedback>

        <View
          style={[
            styles.sheet,
            {
              maxHeight: activeKeyboardHeight > 0 ? availableSheetMaxHeight : '88%',
              marginBottom: remainingKeyboardOverlap,
              paddingBottom: activeKeyboardHeight > 0 ? 12 : sheetBottomPadding,
            },
          ]}
        >
          <View style={styles.headerWrap}>
            <View style={styles.dragHandle} />
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIconBox}>
                  <Feather name="edit-3" size={18} color="#6D28D9" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>{t('edit_tenant_profile')}</Text>
                  <Text style={styles.headerSubtitle}>{t('saved_to_backend_db')}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={handleModalClose} style={styles.closeBtn}>
                <Feather name="x" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            nestedScrollEnabled={true}
            decelerationRate="normal"
            overScrollMode="always"
            bounces={true}
            scrollEventThrottle={16}
            onScrollBeginDrag={handleScrollBeginDrag}
            onScrollEndDrag={handleScrollEndDrag}
            onMomentumScrollEnd={handleScrollEndDrag}
            onScroll={handleScroll}
            onLayout={handleScrollViewLayout}
            contentContainerStyle={
              activeKeyboardHeight > 0 ? styles.scrollContentOpen : styles.scrollContentClosed
            }
          >
            <TenantEditProfileFormFields
              styles={styles}
              fullName={nameInput}
              nameError={nameError}
              emergencyContact={emergencyInput}
              emergencyError={emergencyError}
              gender={genderInput}
              occupation={occupationInput}
              permanentAddress={addressInput}
              aadhaarNumber={aadhaarInput}
              isSaving={isSavingProfile}
              emergencyInputRef={emergencyInputRef}
              occupationInputRef={occupationInputRef}
              addressInputRef={addressInputRef}
              aadhaarInputRef={aadhaarInputRef}
              onFullNameChange={(txt) => {
                setNameInput(txt);
                if (nameError && txt.trim()) setNameError('');
              }}
              onEmergencyChange={(txt) => {
                const limited = sanitizeEmergencyContactInput(txt);
                setEmergencyInput(limited);
                setEmergencyError(
                  getEmergencyContactLiveFeedback(limited, emergencyTouched, userPhone)
                );
              }}
              onEmergencyBlur={() => {
                setEmergencyTouched(true);
                const result = validateEmergencyContact(emergencyInput, userPhone);
                setEmergencyError(result.isValid ? '' : result.error);
              }}
              onEmergencyClear={() => {
                setEmergencyInput('');
                setEmergencyError(emergencyTouched ? t('emergency_contact_required') : '');
              }}
              onGenderChange={setGenderInput}
              onOccupationChange={setOccupationInput}
              onAddressChange={setAddressInput}
              onAadhaarChange={setAadhaarInput}
              onFieldLayout={handleFieldLayout}
              onFieldFocus={handleInputFocus}
              onAddressContentSizeChange={handleAddressContentSizeChange}
              onCancel={handleModalClose}
              onSave={onSave}
              showNameRequiredBadge
              showEmergencyPhoneIcon
              showErrorIcons
              invalidBadgeLabel={t('invalid_number')}
              occupationPlaceholder={t('occupation_placeholder')}
              addressPlaceholder={t('address_placeholder')}
              addressLines={3}
              aadhaarPlaceholder={t('aadhaar_uidai_placeholder')}
              saveLabel={t('save_profile')}
              showSaveCheckIcon
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
