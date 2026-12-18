import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tokenStorage } from '../../../../services/storage/tokenStorage';
import { mockAuthService } from '../../../../services/auth/mockAuthService';
import { useLanguage } from '../../../../utils/LanguageContext';
import { tenantApi, TenantProfileData } from '../../../../services/api/tenantApi';
import { offloadDataUriToCache, safeSetItem } from '../../../../services/storage/asyncStorageSafe';
import {
  clearTenantSessionStorage,
  captureTenantProfilePhoto,
  removeTenantProfilePhoto,
  performTenantAccountDeletion,
} from './tenantProfileStorage';

const PLACEHOLDER_TENANT_NAMES = new Set(['tenant', 'registered tenant']);

function sanitizeTenantName(name?: string | null): string {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed || PLACEHOLDER_TENANT_NAMES.has(trimmed.toLowerCase())) {
    return '';
  }
  return trimmed;
}

export function useTenantProfile() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { language, setLanguage, languages, t } = useLanguage();

  // Real tenant profile fields retrieved from backend
  const [userName, setUserName] = useState<string>('');
  const [userPhone, setUserPhone] = useState<string>('');
  const [emergencyContact, setEmergencyContact] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  const [permanentAddress, setPermanentAddress] = useState<string>('');
  const [occupation, setOccupation] = useState<string>('');
  const [aadhaarNumber, setAadhaarNumber] = useState<string>('');
  const [currentPropertyName, setCurrentPropertyName] = useState<string>('');
  const [currentRoom, setCurrentRoom] = useState<string>('');
  const [currentBed, setCurrentBed] = useState<string>('');
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);

  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(true);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);

  // Modals state
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false);
  const [isPhotoPickerVisible, setIsPhotoPickerVisible] = useState(false);
  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);
  const [isLanguageModalVisible, setIsLanguageModalVisible] = useState(false);
  const [isNotificationsModalVisible, setIsNotificationsModalVisible] = useState(false);
  const [isRequestHistoryModalVisible, setIsRequestHistoryModalVisible] = useState(false);
  const [isPaymentHistoryModalVisible, setIsPaymentHistoryModalVisible] = useState(false);
  const [isStayHistoryModalVisible, setIsStayHistoryModalVisible] = useState(false);
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [isDeleteAccountModalVisible, setIsDeleteAccountModalVisible] = useState(false);
  const [selectedLangTemp, setSelectedLangTemp] = useState(language);

  // Load real profile data from backend API (hydrating from local cache/session immediately)
  const fetchBackendProfile = useCallback(async () => {
    setIsLoadingProfile(true);
    try {
      const [cached, cachedAvatar, session, storedName, storedPhone, rawTenantUser, rawUser] =
        await Promise.all([
          AsyncStorage.getItem('@tenant_profile_data'),
          AsyncStorage.getItem('@tenant_profile_image'),
          mockAuthService.getSession('tenant'),
          AsyncStorage.getItem('tenantName'),
          AsyncStorage.getItem('tenantPhone'),
          AsyncStorage.getItem('@tenant_user'),
          AsyncStorage.getItem('@user'),
        ]);

      let parsedTenantUser: any = null;
      try {
        if (rawTenantUser) parsedTenantUser = JSON.parse(rawTenantUser);
        else if (rawUser) parsedTenantUser = JSON.parse(rawUser);
      } catch {
        parsedTenantUser = null;
      }

      const fallbackPhone =
        route.params?.mobile ||
        session?.user?.phone ||
        storedPhone ||
        parsedTenantUser?.mobile ||
        parsedTenantUser?.mobile_number ||
        parsedTenantUser?.phone ||
        '';

      let registeredLocalName = '';
      if (fallbackPhone) {
        const localUser = await mockAuthService.getUser('tenant', fallbackPhone).catch(() => null);
        registeredLocalName = sanitizeTenantName(localUser?.fullName);
      }

      const fallbackName =
        sanitizeTenantName(route.params?.fullName) ||
        sanitizeTenantName(session?.user?.fullName) ||
        sanitizeTenantName((session?.user as any)?.name) ||
        sanitizeTenantName(storedName) ||
        sanitizeTenantName(parsedTenantUser?.fullName) ||
        sanitizeTenantName(parsedTenantUser?.full_name) ||
        sanitizeTenantName(parsedTenantUser?.name) ||
        registeredLocalName;

      // Immediately hydrate UI from matching local cache/session before network request
      let appliedCached = false;
      if (cached) {
        try {
          const p = JSON.parse(cached);
          const cachedPhone = p.mobileNumber || p.phone || '';
          if (!fallbackPhone || !cachedPhone || cachedPhone.slice(-10) === String(fallbackPhone).slice(-10)) {
            appliedCached = true;
            const cachedName =
              sanitizeTenantName(p.fullName) ||
              sanitizeTenantName(p.full_name) ||
              sanitizeTenantName(p.name) ||
              fallbackName;
            if (cachedName) setUserName(cachedName);
            if (cachedPhone || fallbackPhone) setUserPhone(cachedPhone || fallbackPhone);
            if (p.emergencyContact !== undefined) setEmergencyContact(p.emergencyContact || '');
            if (p.gender !== undefined) setGender(p.gender || '');
            if (p.permanentAddress !== undefined) setPermanentAddress(p.permanentAddress || '');
            if (p.occupation !== undefined) setOccupation(p.occupation || '');
            if (p.aadhaarNumber !== undefined) setAadhaarNumber(p.aadhaarNumber || '');
            if (p.currentPropertyName !== undefined) setCurrentPropertyName(p.currentPropertyName || '');
            if (p.currentRoom !== undefined) setCurrentRoom(p.currentRoom || '');
            if (p.currentBed !== undefined) setCurrentBed(p.currentBed || '');
            if (p.isVerified !== undefined) setIsVerified(Boolean(p.isVerified));
            if (p.profileImage || cachedAvatar) setProfileImageUri(p.profileImage || cachedAvatar);
          }
        } catch {
          // Ignore malformed cached JSON
        }
      }
      if (!appliedCached) {
        if (fallbackName) setUserName(fallbackName);
        if (fallbackPhone) setUserPhone(fallbackPhone);
        if (cachedAvatar) setProfileImageUri(cachedAvatar);
      }

      const token = await tokenStorage.getAccessToken('TENANT');
      if (!token) {
        setIsLoadingProfile(false);
        return;
      }

      // Query backend /api/v1/tenants/me/
      const res = await tenantApi.getProfile();
      if (res?.data?.data) {
        const data = res.data.data;
        const backendName =
          sanitizeTenantName(data.fullName) ||
          sanitizeTenantName((data as any).full_name) ||
          sanitizeTenantName(data.name);
        const resolvedName = backendName || fallbackName;
        const resolvedPhone = data.mobileNumber || data.phone || fallbackPhone;

        // If backend profile has no name yet but we have the tenant's name locally, sync it to backend
        if (!backendName && fallbackName) {
          tenantApi.updateProfile({ fullName: fallbackName }).catch(() => { });
        }

        setUserName(resolvedName);
        setUserPhone(resolvedPhone);
        setEmergencyContact(data.emergencyContact || '');
        setGender(data.gender || '');
        setPermanentAddress(data.permanentAddress || '');
        setOccupation(data.occupation || '');
        setAadhaarNumber(data.aadhaarNumber || '');
        setCurrentPropertyName(data.currentPropertyName || '');
        setCurrentRoom(data.currentRoom || '');
        setCurrentBed(data.currentBed || '');
        setIsVerified(Boolean(data.isVerified));

        if (resolvedName) {
          await AsyncStorage.setItem('tenantName', resolvedName).catch(() => { });
        }
        if (resolvedPhone) {
          await AsyncStorage.setItem('tenantPhone', resolvedPhone).catch(() => { });
        }

        if (data.profileImage) {
          setProfileImageUri(data.profileImage);
          const safeAvatar = await offloadDataUriToCache(data.profileImage, 'tenant_profile');
          if (safeAvatar) {
            await safeSetItem('@tenant_profile_image', safeAvatar, { optional: true });
          }
        } else {
          setProfileImageUri(null);
          await AsyncStorage.removeItem('@tenant_profile_image').catch(() => { });
        }

        const profileToCache = resolvedName && !backendName ? { ...data, fullName: resolvedName, name: resolvedName } : data;
        const safeProfile = profileToCache.profileImage
          ? {
            ...profileToCache,
            profileImage: await offloadDataUriToCache(profileToCache.profileImage, 'tenant_profile'),
          }
          : profileToCache;
        await safeSetItem('@tenant_profile_data', JSON.stringify(safeProfile), { optional: true });
      }
    } catch (err: any) {
      console.warn('Could not load tenant profile from backend:', err?.message || err);
    } finally {
      setIsLoadingProfile(false);
    }
  }, [route.params]);

  useFocusEffect(
    useCallback(() => {
      void fetchBackendProfile();
    }, [fetchBackendProfile])
  );

  const handleSaveProfile = async (updatedData: Partial<TenantProfileData>) => {
    setIsSavingProfile(true);
    try {
      const res = await tenantApi.updateProfile(updatedData);
      if (res?.data?.data) {
        const data = res.data.data;
        const savedName = sanitizeTenantName(data.fullName) || sanitizeTenantName(data.name);
        if (savedName) {
          setUserName(savedName);
          await AsyncStorage.setItem('tenantName', savedName).catch(() => { });
        }
        if (data.emergencyContact !== undefined) setEmergencyContact(data.emergencyContact);
        if (data.gender !== undefined) setGender(data.gender);
        if (data.permanentAddress !== undefined) setPermanentAddress(data.permanentAddress);
        if (data.occupation !== undefined) setOccupation(data.occupation);
        if (data.aadhaarNumber !== undefined) setAadhaarNumber(data.aadhaarNumber);

        const safeProfile = data.profileImage
          ? {
            ...data,
            profileImage: await offloadDataUriToCache(data.profileImage, 'tenant_profile'),
          }
          : data;
        await safeSetItem('@tenant_profile_data', JSON.stringify(safeProfile), { optional: true });
        Alert.alert(t('profile_saved_title'), t('profile_saved_server_msg'));
        setIsEditProfileVisible(false);
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t('failed_save_profile_retry');
      Alert.alert(t('save_failed_title'), msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const resetToRoleSelection = () => {
    const rootNav = navigation?.getParent?.() || navigation;
    rootNav?.reset({
      index: 0,
      routes: [{ name: 'RoleSelection', params: { skipSplash: true } }],
    });
  };

  const handleLogout = async () => {
    setIsLogoutModalVisible(false);
    await clearTenantSessionStorage();
    resetToRoleSelection();
  };

  const handleCameraPress = () => {
    setIsPhotoPickerVisible(true);
  };

  const handleTakePhoto = async () => {
    setIsPhotoPickerVisible(false);
    const photoUri = await captureTenantProfilePhoto('camera');
    if (photoUri) setProfileImageUri(photoUri);
  };

  const handlePickGallery = async () => {
    setIsPhotoPickerVisible(false);
    const photoUri = await captureTenantProfilePhoto('gallery');
    if (photoUri) setProfileImageUri(photoUri);
  };

  const handleRemovePhoto = async () => {
    setIsPhotoPickerVisible(false);
    setProfileImageUri(null);
    await removeTenantProfilePhoto();
  };

  const handleSupportPress = () => {
    setIsSettingsModalVisible(false);
    navigation?.navigate?.('SupportCenter', { userType: 'tenant' });
  };

  const handleOpenLanguages = () => {
    setSelectedLangTemp(language);
    setIsLanguageModalVisible(true);
  };

  const handleSelectLanguage = async (code: string) => {
    setSelectedLangTemp(code);
    await setLanguage(code);
    setIsLanguageModalVisible(false);
  };

  const handleOpenNotifications = () => {
    if (navigation?.navigate) {
      try {
        navigation.navigate('TenantNotifications');
        return;
      } catch {
        // Fallback
      }
    }
    setIsNotificationsModalVisible(true);
  };

  const handleOpenRequestHistory = () => {
    if (navigation?.navigate) {
      try {
        navigation.navigate('TenantRequestHistory');
        return;
      } catch {
        // Fallback
      }
    }
    setIsRequestHistoryModalVisible(true);
  };

  const handleOpenPaymentHistory = () => {
    if (navigation?.navigate) {
      try {
        navigation.navigate('TenantPaymentHistory');
        return;
      } catch {
        try {
          navigation.navigate('PaymentHistory');
          return;
        } catch {
          // Fallback
        }
      }
    }
    setIsPaymentHistoryModalVisible(true);
  };

  const handleOpenStayHistory = () => {
    if (navigation?.navigate) {
      try {
        navigation.navigate('TenantStayHistory');
        return;
      } catch {
        try {
          navigation.navigate('StayHistory');
          return;
        } catch {
          // Fallback
        }
      }
    }
  };

  const handleOpenEditProfile = () => {
    if (navigation?.navigate) {
      try {
        navigation.navigate('TenantEditProfile', {
          userName,
          userPhone,
          emergencyContact,
          gender,
          permanentAddress,
          occupation,
          aadhaarNumber,
        });
        return;
      } catch {
        // Fallback to modal if navigation route is unavailable
      }
    }
    setIsEditProfileVisible(true);
  };

  const handleOpenSettings = () => {
    setIsSettingsModalVisible(true);
  };

  const handleDeleteAccount = async () => {
    setIsDeleteAccountModalVisible(false);
    setIsSettingsModalVisible(false);
    await performTenantAccountDeletion(resetToRoleSelection);
  };

  return {
    navigation,
    route,
    language,
    languages,
    t,
    userName,
    setUserName,
    userPhone,
    setUserPhone,
    emergencyContact,
    setEmergencyContact,
    gender,
    setGender,
    permanentAddress,
    setPermanentAddress,
    occupation,
    setOccupation,
    aadhaarNumber,
    setAadhaarNumber,
    currentPropertyName,
    currentRoom,
    currentBed,
    isVerified,
    profileImageUri,
    isLoadingProfile,
    isSavingProfile,
    fetchBackendProfile,
    handleSaveProfile,
    isEditProfileVisible,
    setIsEditProfileVisible,
    isPhotoPickerVisible,
    setIsPhotoPickerVisible,
    isLogoutModalVisible,
    setIsLogoutModalVisible,
    isLanguageModalVisible,
    setIsLanguageModalVisible,
    isNotificationsModalVisible,
    setIsNotificationsModalVisible,
    isRequestHistoryModalVisible,
    setIsRequestHistoryModalVisible,
    isPaymentHistoryModalVisible,
    setIsPaymentHistoryModalVisible,
    isStayHistoryModalVisible,
    setIsStayHistoryModalVisible,
    isSettingsModalVisible,
    setIsSettingsModalVisible,
    isDeleteAccountModalVisible,
    setIsDeleteAccountModalVisible,
    selectedLangTemp,
    setSelectedLangTemp,
    handleLogout,
    handleCameraPress,
    handleTakePhoto,
    handlePickGallery,
    handleRemovePhoto,
    handleSupportPress,
    handleOpenLanguages,
    handleSelectLanguage,
    handleOpenNotifications,
    handleOpenRequestHistory,
    handleOpenPaymentHistory,
    handleOpenStayHistory,
    handleOpenEditProfile,
    handleOpenSettings,
    handleDeleteAccount,
  };
}

export type TenantProfileHookReturn = ReturnType<typeof useTenantProfile>;
