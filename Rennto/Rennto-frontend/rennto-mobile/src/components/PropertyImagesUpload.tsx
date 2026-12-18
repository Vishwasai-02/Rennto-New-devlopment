import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BACKEND_URL } from '../config/app.config';
import { apiClient } from '../services/api/apiClient';
import { compressImageTo100KB } from '../utils/imageCompressor';
import { offloadDataUriToCache, safeSetItem } from '../services/storage/asyncStorageSafe';
import { useLanguage } from '../utils/LanguageContext';

interface PropertyImagesUploadProps {
  ownerPhone?: string;
  propertyCode?: string;
  onImagesUpdated?: (images: string[]) => void;
}

const getStorageKey = (ownerPhone?: string, propertyCode?: string): string => {
  const clean = ownerPhone ? ownerPhone.replace(/\D/g, '').slice(-10) : '';
  const propSuffix = propertyCode ? `_${propertyCode.trim()}` : '';
  return clean ? `@owner_property_images_${clean}${propSuffix}` : `@owner_property_images${propSuffix}`;
};

export const PropertyImagesUpload = ({
  ownerPhone,
  propertyCode,
  onImagesUpdated,
}: PropertyImagesUploadProps) => {
  const { t } = useLanguage();
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const cleanPhone = ownerPhone ? ownerPhone.replace(/\D/g, '').slice(-10) : '';
  const resolvedPropertyCode =
    propertyCode && !String(propertyCode).startsWith('owner_') ? String(propertyCode).trim() : '';
  const storageKey = getStorageKey(ownerPhone, resolvedPropertyCode || propertyCode);
  const phoneFallbackStorageKey = getStorageKey(ownerPhone);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const raw =
          (await AsyncStorage.getItem(storageKey)) ||
          (phoneFallbackStorageKey !== storageKey
            ? await AsyncStorage.getItem(phoneFallbackStorageKey)
            : null);
        if (!isMounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setImages(parsed.filter((u) => typeof u === 'string' && u.trim().length > 0));
        }
      } catch {}
    })();

    if (cleanPhone) {
      const propQuery = resolvedPropertyCode
        ? `?property_code=${encodeURIComponent(resolvedPropertyCode)}`
        : '';
      apiClient
        .get(`${BACKEND_URL}/api/owner_data/${encodeURIComponent(cleanPhone)}/${propQuery}`)
        .then(async (res) => {
          const data = res?.data;
          if (!isMounted || !data) return;
          const propDetails = data.step2?.property_details || data.property_details || data;
          const serverGallery: string[] = Array.isArray(propDetails?.gallery_images)
            ? propDetails.gallery_images.filter((u: any) => typeof u === 'string' && u.trim().length > 0)
            : [];
          const serverCover =
            typeof propDetails?.cover_image === 'string' && propDetails.cover_image.trim()
              ? propDetails.cover_image.trim()
              : '';
          const merged = [
            ...(serverCover ? [serverCover] : []),
            ...serverGallery,
          ].filter((u, idx, arr) => arr.indexOf(u) === idx);
          if (merged.length > 0 && isMounted) {
            setImages(merged);
            const cachedList = (
              await Promise.all(
                merged.map((u, idx) => offloadDataUriToCache(u, `prop_upload_${cleanPhone}_${idx}`))
              )
            ).filter(Boolean);
            const json = JSON.stringify(cachedList.length > 0 ? cachedList : merged);
            await safeSetItem(storageKey, json, { optional: true }).catch(() => {});
            if (phoneFallbackStorageKey !== storageKey) {
              await safeSetItem(phoneFallbackStorageKey, json, { optional: true }).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [storageKey, phoneFallbackStorageKey, cleanPhone, resolvedPropertyCode]);

  const syncImagesToBackend = useCallback(
    async (nextImages: string[]) => {
      if (!cleanPhone) return;
      const bodyPayload = {
        ...(resolvedPropertyCode ? { property_code: resolvedPropertyCode } : {}),
        cover_image: nextImages[0] || '',
        gallery_images: nextImages,
      };
      const url = `${BACKEND_URL}/api/owner_profile_update/${encodeURIComponent(cleanPhone)}/`;
      try {
        await apiClient.put(url, bodyPayload, { timeout: 30000 });
      } catch (err: any) {
        if (err?.response?.status === 405) {
          await apiClient.post(url, bodyPayload, { timeout: 30000 });
        } else {
          throw err;
        }
      }
    },
    [cleanPhone, resolvedPropertyCode]
  );

  const persistImages = async (nextImages: string[]) => {
    setImages(nextImages);
    Promise.all(
      nextImages.map((u, idx) => offloadDataUriToCache(u, `prop_upload_${cleanPhone || 'p'}_${idx}`))
    )
      .then(async (safeList) => {
        const json = JSON.stringify(safeList.filter(Boolean));
        await safeSetItem(storageKey, json, { optional: true });
        if (phoneFallbackStorageKey !== storageKey) {
          await safeSetItem(phoneFallbackStorageKey, json, { optional: true });
        }
      })
      .catch(() => {});

    try {
      await syncImagesToBackend(nextImages);
      onImagesUpdated?.(nextImages);
    } catch {
      Alert.alert(
        'Sync Warning',
        'Images were saved locally, but could not sync to the server. Please check your connection and try again.'
      );
    }
  };

  const ensurePickerPermission = async (
    getPerm: () => Promise<ImagePicker.PermissionResponse>,
    reqPerm: () => Promise<ImagePicker.PermissionResponse>,
    title: string,
    message: string
  ): Promise<boolean> => {
    const permission = await getPerm();
    if (permission.granted) return true;
    const requested = await reqPerm();
    if (requested.granted) return true;
    Alert.alert(title, message);
    return false;
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await ensurePickerPermission(
        ImagePicker.getCameraPermissionsAsync,
        ImagePicker.requestCameraPermissionsAsync,
        'Camera Permission Required',
        'Please allow camera access in your device settings to take property photos.'
      );
      if (!hasPermission) return;

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setUploading(true);
        const compressedUri = await compressImageTo100KB(result.assets[0].uri);
        const nextImages = [...images, compressedUri].slice(0, 30);
        await persistImages(nextImages);
        setUploading(false);
        Alert.alert(t('success'), t('property_photo_uploaded_msg'));
      }
    } catch (err: any) {
      setUploading(false);
      Alert.alert(
        t('camera_error_title'),
        err?.message || t('unable_open_camera_gallery_fallback')
      );
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const hasPermission = await ensurePickerPermission(
        ImagePicker.getMediaLibraryPermissionsAsync,
        ImagePicker.requestMediaLibraryPermissionsAsync,
        t('gallery_permission_required'),
        t('allow_photo_library_property_msg')
      );
      if (!hasPermission) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.length) {
        setUploading(true);
        const rawUris = result.assets.map((a) => a.uri).filter(Boolean);
        const compressedUris = await Promise.all(
          rawUris.map(async (u) => {
            try {
              return await compressImageTo100KB(u);
            } catch {
              return u;
            }
          })
        );
        const nextImages = [...images, ...compressedUris].slice(0, 30);
        await persistImages(nextImages);
        setUploading(false);
        Alert.alert(t('success'), t('property_images_uploaded_msg'));
      }
    } catch {
      setUploading(false);
      Alert.alert(t('error'), t('failed_pick_gallery_images'));
    }
  };

  const handleRemoveImage = async (index: number) => {
    setUploading(true);
    await persistImages(images.filter((_, i) => i !== index));
    setUploading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>{t('upload_hq_property_photos_subtitle')}</Text>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.cameraBtn]}
          onPress={handleTakePhoto}
          activeOpacity={0.75}
          disabled={uploading}
        >
          <Ionicons name="camera-outline" size={20} color="#7C3AED" />
          <Text style={styles.cameraBtnText}>{t('camera_btn')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.galleryBtn]}
          onPress={handlePickFromGallery}
          activeOpacity={0.75}
          disabled={uploading}
        >
          <Ionicons name="images-outline" size={20} color="#0284C7" />
          <Text style={styles.galleryBtnText}>{t('gallery_btn')}</Text>
        </TouchableOpacity>
      </View>

      {uploading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#7C3AED" />
          <Text style={styles.loadingText}>{t('adding_photos_dots')}</Text>
        </View>
      )}

      {images.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="images-outline" size={34} color="#94A3B8" />
          <Text style={styles.emptyTitle}>{t('no_property_images_added')}</Text>
          <Text style={styles.emptySubtitle}>{t('use_camera_gallery_above')}</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {images.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={styles.imageCard}>
              <Image source={{ uri }} style={styles.img} />
              <TouchableOpacity style={styles.deleteBadge} onPress={() => handleRemoveImage(idx)}>
                <Ionicons name="close" size={14} color="#FFF" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 14,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  cameraBtn: {
    backgroundColor: '#F5F3FF',
    borderColor: '#C4B5FD',
  },
  cameraBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7C3AED',
  },
  galleryBtn: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  galleryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0284C7',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageCard: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  img: {
    width: '100%',
    height: '100%',
  },
  deleteBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PropertyImagesUpload;
