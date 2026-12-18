import { Alert } from 'react-native';
import { translateText } from '../../../../utils/LanguageContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { tokenStorage } from '../../../../services/storage/tokenStorage';
import { apiClient } from '../../../../services/api/apiClient';
import { revokeTenantRefreshToken } from '../../../../services/auth/sessionManager';
import { tenantApi } from '../../../../services/api/tenantApi';
import { offloadDataUriToCache, safeSetItem } from '../../../../services/storage/asyncStorageSafe';

export const TENANT_SESSION_CLEAR_KEYS = [
  'userToken',
  'userRole',
  'tenantName',
  '@tenant_token',
  '@tenant_user',
  '@token',
  '@user',
  '@tenant_active_stay',
  '@tenant_profile_image',
  '@tenant_profile_data',
  '@rennto:current_tenant_session',
  '@rennto:current_auth_session',
];

export const clearTenantSessionStorage = async (): Promise<void> => {
  try {
    await revokeTenantRefreshToken();
    await tokenStorage.clearTokens('TENANT');
    await AsyncStorage.multiRemove(TENANT_SESSION_CLEAR_KEYS);
  } catch {
    // Ignore errors on clearing
  }
};

export const performTenantAccountDeletion = async (
  onDone: () => void
): Promise<void> => {
  try {
    const token = await tokenStorage.getAccessToken('TENANT');
    if (token) {
      await apiClient.delete('/users/me/');
    }
    await clearTenantSessionStorage();
    Alert.alert(translateText('account_deleted_title'), translateText('tenant_account_deleted_msg'));
    onDone();
  } catch (err: any) {
    const msg =
      err?.response?.data?.error?.message ||
      err?.response?.data?.message ||
      translateText('unable_delete_account_msg');
    Alert.alert(translateText('delete_account_failed'), msg);
  }
};

export const captureTenantProfilePhoto = async (
  source: 'camera' | 'gallery'
): Promise<string | null> => {
  const isCamera = source === 'camera';
  try {
    const { status } = isCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        isCamera ? translateText('camera_permission_required') : translateText('gallery_permission_required'),
        isCamera
          ? translateText('camera_permission_profile_msg')
          : translateText('gallery_permission_profile_msg')
      );
      return null;
    }

    const result = isCamera
      ? await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.6,
          base64: true,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.6,
          base64: true,
        });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    const asset = result.assets[0];
    const photoUri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
    const safeAvatar = await offloadDataUriToCache(photoUri, 'tenant_profile');
    if (safeAvatar) {
      await safeSetItem('@tenant_profile_image', safeAvatar, { optional: true });
    }
    tenantApi.updateProfile({ profileImage: photoUri }).catch(() => {});
    return photoUri;
  } catch (err: any) {
    Alert.alert(
      translateText('error'),
      err?.message || (isCamera ? translateText('unable_open_camera') : translateText('unable_open_gallery'))
    );
    return null;
  }
};

export const removeTenantProfilePhoto = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem('@tenant_profile_image');
    tenantApi.updateProfile({ profileImage: '' }).catch(() => {});
  } catch {
    // silent
  }
};
