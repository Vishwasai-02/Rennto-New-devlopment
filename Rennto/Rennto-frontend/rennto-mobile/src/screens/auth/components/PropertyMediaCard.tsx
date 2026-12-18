import React from 'react';
import { View, Text, Pressable, Image, ActivityIndicator } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { useLanguage } from '../../../utils/LanguageContext';

interface PropertyMediaCardProps {
  coverImage: string | null;
  onOpenUploadCover: () => void;
  galleryImages: string[];
  setGalleryImages: React.Dispatch<React.SetStateAction<string[]>>;
  onOpenUploadGallery: () => void;
  isProcessingMedia: boolean;
}

export function PropertyMediaCard({
  coverImage,
  onOpenUploadCover,
  galleryImages,
  setGalleryImages,
  onOpenUploadGallery,
  isProcessingMedia,
}: PropertyMediaCardProps) {
  const { t } = useLanguage();
  return (
    <>
      {/* Cover Image */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardIconBox}>
            <Ionicons name="image-outline" size={20} color={colors.purpleLight} />
          </View>
          <View style={styles.cardHeaderTextGroup}>
            <Text style={styles.cardTitle}>
              {t('cover_image_label')} <Text style={styles.requiredStar}>*</Text>
            </Text>
            <Text style={styles.cardSubtitle}>{t('cover_image_subtitle')}</Text>
          </View>
        </View>

        {coverImage ? (
          <View style={styles.coverPreviewContainer}>
            <Image source={{ uri: coverImage }} style={styles.coverImage} resizeMode="contain" />
            <View style={styles.coverOverlayBar}>
              <View style={styles.coverStatusLeft}>
                <Ionicons name="checkmark-circle" size={18} color={colors.successGreen} />
                <Text style={styles.coverStatusText}>{t('cover_image_uploaded_under_100kb')}</Text>
              </View>
              <Pressable onPress={onOpenUploadCover} style={styles.coverChangeBtn}>
                <Feather name="edit-2" size={12} color="#FFFFFF" />
                <Text style={styles.coverChangeBtnText}>{t('change')}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={onOpenUploadCover} style={styles.dashedUploadBox}>
            <View style={styles.uploadCircleBadge}>
              <Ionicons name="cloud-upload-outline" size={26} color={colors.purpleLight} />
            </View>
            <Text style={styles.uploadTitle}>{t('upload_cover_image')}</Text>
            <Text style={styles.uploadSubtitle1}>{t('full_image_no_crop')}</Text>
            <Text style={styles.uploadSubtitle2}>{t('auto_compressed_100kb')}</Text>
          </Pressable>
        )}
      </View>

      {/* Property Gallery */}
      <View style={styles.card}>
        <View style={[styles.cardHeader, { justifyContent: 'space-between', alignItems: 'center' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <View style={styles.cardIconBox}>
              <Ionicons name="images-outline" size={20} color={colors.purpleLight} />
            </View>
            <View style={styles.cardHeaderTextGroup}>
              <Text style={styles.cardTitle}>
                {t('property_gallery')} <Text style={styles.requiredStar}>*</Text>
              </Text>
              <Text style={styles.cardSubtitle}>{t('upload_room_property_photos')}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {galleryImages.length > 1 && (
              <Pressable onPress={() => setGalleryImages([])} hitSlop={6}>
                <Text style={{ fontSize: 12, color: colors.dangerRed, fontWeight: '600' }}>{t('clear_all')}</Text>
              </Pressable>
            )}
            {galleryImages.length > 0 && (
              <View style={styles.galleryBadgePill}>
                <Text style={styles.galleryBadgeText}>{galleryImages.length}/30</Text>
              </View>
            )}
          </View>
        </View>

        <Pressable onPress={onOpenUploadGallery} style={styles.dashedUploadBox}>
          <View style={styles.uploadCircleBadge}>
            <MaterialCommunityIcons name="image-multiple-outline" size={26} color={colors.purpleLight} />
          </View>
          <Text style={styles.uploadTitle}>{t('upload_property_gallery')}</Text>
          <Text style={styles.uploadSubtitle1}>{t('select_multiple_images_no_crop')}</Text>
          <Text style={styles.uploadSubtitle2}>{t('auto_compressed_up_to_30')}</Text>
        </Pressable>

        {isProcessingMedia && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 12,
              gap: 8,
              backgroundColor: colors.purpleSoft,
              borderRadius: 12,
              marginTop: 10,
            }}
          >
            <ActivityIndicator size="small" color={colors.purplePrimary} />
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.purplePrimary }}>
              {t('processing_optimizing_photos')}
            </Text>
          </View>
        )}

        {galleryImages.length > 0 && (
          <View style={styles.galleryGrid}>
            {galleryImages.map((uri, index) => (
              <View key={index} style={styles.galleryThumbBox}>
                <Image source={{ uri }} style={styles.galleryThumbImage} resizeMode="contain" />
                <View style={styles.galleryIndexBadge}>
                  <Text style={styles.galleryIndexText}>#{index + 1}</Text>
                </View>
                <Pressable
                  onPress={() => setGalleryImages((prev) => prev.filter((_, i) => i !== index))}
                  style={styles.galleryDeleteBtn}
                >
                  <Ionicons name="close" size={13} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
            {galleryImages.length < 30 && (
              <Pressable onPress={onOpenUploadGallery} style={styles.addMoreThumbBox}>
                <Ionicons name="add" size={22} color={colors.purplePrimary} />
                <Text style={styles.addMoreText}>{t('add_more')}</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      <View style={[styles.card, { paddingVertical: 14 }]}>
        <View style={styles.secureBanner}>
          <View style={styles.secureBadgeCircle}>
            <MaterialCommunityIcons name="shield" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.secureTextGroup}>
            <Text style={styles.secureTitle}>{t('secure_registration')}</Text>
            <Text style={styles.secureDescription}>{t('bank_level_encryption_desc')}</Text>
          </View>
        </View>
      </View>
    </>
  );
}

