import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { useLanguage } from '../../../../utils/LanguageContext';
import { tenantApi, TenantProfileData } from '../../../../services/api/tenantApi';
import { offloadDataUriToCache, safeSetItem } from '../../../../services/storage/asyncStorageSafe';
import { styles } from './TenantEditProfileScreen.styles';
import { TenantEditProfileFormFields } from './TenantEditProfileFormFields';
import { useEditProfileScreenScroll } from './useEditProfileScreenScroll';
import {
  EditProfileFieldKey,
  EditProfileScrollTargetInput,
  computeEditProfileScrollMetrics,
  validateEmergencyContact,
  sanitizeEmergencyContactInput,
  getEmergencyContactLiveFeedback,
} from './tenantProfileValidation';

export type { EditProfileFieldKey, EditProfileScrollTargetInput };
export { computeEditProfileScrollMetrics };

export interface TenantEditProfileRouteParams {
  userName?: string;
  userPhone?: string;
  emergencyContact?: string;
  gender?: string;
  permanentAddress?: string;
  occupation?: string;
  aadhaarNumber?: string;
}

export const TenantEditProfileScreen: React.FC = () => {
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const initialParams = (route?.params || {}) as TenantEditProfileRouteParams;

  const [fullName, setFullName] = useState(initialParams.userName ?? '');
  const [userPhone, setUserPhone] = useState(initialParams.userPhone ?? '');
  const [emergencyContact, setEmergencyContact] = useState(() =>
    sanitizeEmergencyContactInput(initialParams.emergencyContact ?? '')
  );
  const [gender, setGender] = useState(initialParams.gender ?? '');
  const [occupation, setOccupation] = useState(initialParams.occupation ?? '');
  const [permanentAddress, setPermanentAddress] = useState(
    initialParams.permanentAddress ?? ''
  );
  const [aadhaarNumber, setAadhaarNumber] = useState(initialParams.aadhaarNumber ?? '');

  const [nameError, setNameError] = useState('');
  const [emergencyError, setEmergencyError] = useState('');
  const [emergencyTouched, setEmergencyTouched] = useState(false);
  const [aadhaarError, setAadhaarError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingInitial, setIsLoadingInitial] = useState(
    !initialParams.userName && !initialParams.userPhone
  );

  const hasEditedRef = useRef(false);
  const emergencyInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const occupationInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const addressInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const aadhaarInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const {
    scrollViewRef,
    keyboardHeight,
    remainingOverlap,
    scrollToField,
    handleFieldFocus,
    handleFieldBlur,
    handleFieldLayout,
    handleScrollViewLayout,
    handleScrollBeginDrag,
    handleScrollEndDrag,
    handleScroll,
    handleFormCardLayout,
  } = useEditProfileScreenScroll();

  useEffect(() => {
    if (initialParams.userName || initialParams.userPhone) return;

    let isMounted = true;
    const loadProfileFallback = async () => {
      try {
        const res = await tenantApi.getProfile();
        const data = res?.data?.data;
        if (!isMounted || !data || hasEditedRef.current) return;
        setFullName(data.fullName || data.name || '');
        setUserPhone(data.mobileNumber || data.phone || '');
        setEmergencyContact(sanitizeEmergencyContactInput(data.emergencyContact || ''));
        setGender(data.gender || '');
        setOccupation(data.occupation || '');
        setPermanentAddress(data.permanentAddress || '');
        setAadhaarNumber(data.aadhaarNumber || '');
      } catch {
        // Keep empty defaults if offline; user can still edit
      } finally {
        if (isMounted) setIsLoadingInitial(false);
      }
    };

    loadProfileFallback();
    return () => { isMounted = false; };
  }, [initialParams.userName, initialParams.userPhone]);

  const handleCancel = useCallback(() => {
    Keyboard.dismiss();
    navigation.goBack();
  }, [navigation]);

  const handleSave = async () => {
    let valid = true;
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setNameError(t('enter_full_name_min_2'));
      valid = false;
    } else {
      setNameError('');
    }

    setEmergencyTouched(true);
    const emergencyValidation = validateEmergencyContact(emergencyContact, userPhone);
    if (!emergencyValidation.isValid) {
      setEmergencyError(emergencyValidation.error);
      valid = false;
    } else {
      setEmergencyError('');
    }

    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    if (cleanAadhaar.length > 0 && cleanAadhaar.length !== 12) {
      setAadhaarError(t('aadhaar_12_digits_error'));
      valid = false;
    } else {
      setAadhaarError('');
    }

    if (!valid) {
      if (trimmedName.length < 2) scrollToField('fullName', true);
      else if (!emergencyValidation.isValid) scrollToField('emergencyContact', true);
      else scrollToField('aadhaarNumber', true);
      return;
    }

    const payload: Partial<TenantProfileData> = {
      fullName: trimmedName,
      emergencyContact: emergencyValidation.cleaned,
      gender,
      permanentAddress: permanentAddress.trim(),
      occupation: occupation.trim(),
      aadhaarNumber: cleanAadhaar,
    };

    setIsSaving(true);
    try {
      const res = await tenantApi.updateProfile(payload);
      const data = res?.data?.data;
      if (data) {
        const safeProfile = data.profileImage
          ? {
              ...data,
              profileImage: await offloadDataUriToCache(data.profileImage, 'tenant_profile'),
            }
          : data;
        await safeSetItem('@tenant_profile_data', JSON.stringify(safeProfile), {
          optional: true,
        });
        const savedName = (data.fullName || data.name || trimmedName).trim();
        if (savedName) {
          await AsyncStorage.setItem('tenantName', savedName).catch(() => {});
        }
      }
      Keyboard.dismiss();
      navigation.goBack();
      Alert.alert(
        `${t('profile_saved_title')} 🎉`,
        t('profile_saved_server_msg')
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t('failed_save_profile');
      Alert.alert(t('save_failed'), msg);
    } finally {
      setIsSaving(false);
    }
  };

  const dynamicBottomPadding =
    (keyboardHeight > 0 ? remainingOverlap + 24 : 28) + Math.max(insets.bottom, 16);

  return (
    <View style={styles.root}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#6D28D9" />

      <LinearGradient
        colors={['#6D28D9', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={handleCancel}
            activeOpacity={0.75}
            accessibilityLabel="Back to profile"
          >
            <Feather name="arrow-left" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>{t('edit_profile')}</Text>
            <Text style={styles.headerSubtitle}>{t('update_verified_tenant_details')}</Text>
          </View>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {isLoadingInitial ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#6D28D9" />
            <Text style={styles.loadingText}>{t('loading_your_profile')}</Text>
          </View>
        ) : (
          <ScrollView
            ref={scrollViewRef}
            style={styles.flexOne}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: dynamicBottomPadding },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            decelerationRate="normal"
            overScrollMode="always"
            bounces={true}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScrollBeginDrag={handleScrollBeginDrag}
            onScrollEndDrag={handleScrollEndDrag}
            onMomentumScrollEnd={handleScrollEndDrag}
            onScroll={handleScroll}
            onLayout={handleScrollViewLayout}
          >
            <View style={styles.formCard} onLayout={handleFormCardLayout}>
              <TenantEditProfileFormFields
                styles={styles}
                fullName={fullName}
                nameError={nameError}
                emergencyContact={emergencyContact}
                emergencyError={emergencyError}
                gender={gender}
                occupation={occupation}
                permanentAddress={permanentAddress}
                aadhaarNumber={aadhaarNumber}
                aadhaarError={aadhaarError}
                isSaving={isSaving}
                emergencyInputRef={emergencyInputRef}
                occupationInputRef={occupationInputRef}
                addressInputRef={addressInputRef}
                aadhaarInputRef={aadhaarInputRef}
                onFullNameChange={(txt) => {
                  hasEditedRef.current = true;
                  setFullName(txt);
                  if (nameError) setNameError('');
                }}
                onEmergencyChange={(txt) => {
                  hasEditedRef.current = true;
                  const limited = sanitizeEmergencyContactInput(txt);
                  setEmergencyContact(limited);
                  setEmergencyError(
                    getEmergencyContactLiveFeedback(limited, emergencyTouched, userPhone)
                  );
                }}
                onEmergencyBlur={() => {
                  setEmergencyTouched(true);
                  const result = validateEmergencyContact(emergencyContact, userPhone);
                  setEmergencyError(result.isValid ? '' : result.error);
                }}
                onEmergencyClear={() => {
                  hasEditedRef.current = true;
                  setEmergencyContact('');
                  setEmergencyError(
                    emergencyTouched ? t('emergency_contact_required') : ''
                  );
                }}
                onGenderChange={(value) => {
                  hasEditedRef.current = true;
                  setGender(value);
                }}
                onOccupationChange={(txt) => {
                  hasEditedRef.current = true;
                  setOccupation(txt);
                }}
                onAddressChange={(txt) => {
                  hasEditedRef.current = true;
                  setPermanentAddress(txt);
                }}
                onAadhaarChange={(txt) => {
                  hasEditedRef.current = true;
                  setAadhaarNumber(txt.replace(/\D/g, ''));
                  if (aadhaarError) setAadhaarError('');
                }}
                onFieldLayout={handleFieldLayout}
                onFieldFocus={handleFieldFocus}
                onFieldBlur={handleFieldBlur}
                onCancel={handleCancel}
                onSave={handleSave}
                emergencyHelperText={t('emergency_helper_text')}
                occupationPlaceholder={t('occupation_placeholder')}
                addressPlaceholder={t('enter_full_permanent_address')}
                aadhaarPlaceholder={t('optional_12_digit_aadhaar')}
                aadhaarHelperText={t('optional_kyc_helper')}
                saveLabel={t('save_changes')}
              />
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};

export default TenantEditProfileScreen;
