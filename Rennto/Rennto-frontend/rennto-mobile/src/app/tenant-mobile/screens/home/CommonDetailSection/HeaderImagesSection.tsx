import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './HeaderImagesSection.styles';
import { HeaderImagesSectionProps } from './types';
import { HOSTEL_IMAGE_ITEMS, HostelImageItem } from '../HostelDetailsScreen/hostel.data';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function HeaderImagesSection({
  topInset = 0,
  onBack,
  onShare,
  images,
  showFloatingHeader = false,
}: HeaderImagesSectionProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const scrollRef = useRef<any>(null);

  const galleryItems: HostelImageItem[] =
    images && images.length > 0
      ? images.map((img, idx) => {
          const match = HOSTEL_IMAGE_ITEMS[idx];
          return {
            id: `custom-img-${idx}`,
            source: img,
            title: idx === 0 ? 'Main Cover Photo' : (match?.title || `Property View ${idx + 1}`),
            category: idx === 0 ? 'Cover Image' : (match?.category || `Photo ${idx + 1}`),
          };
        })
      : HOSTEL_IMAGE_ITEMS;

  const currentItem = galleryItems[activeImageIndex] || galleryItems[0];

  const handleSelectThumbnail = (index: number) => {
    setActiveImageIndex(index);
    scrollRef.current?.scrollTo({
      x: index * SCREEN_WIDTH,
      animated: true,
    });
  };

  return (
    <View style={s.container}>
      {/* Main Gallery Carousel */}
      <View style={s.galleryContainer}>
        {showFloatingHeader && (
          <View style={[s.floatingTopBar, { top: Math.max(topInset, 16) }]}>
            <TouchableOpacity
              style={s.floatingActionButton}
              onPress={onBack}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={22} color="#0F172A" />
            </TouchableOpacity>
            <TouchableOpacity
              style={s.floatingActionButton}
              onPress={onShare}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={20} color="#0F172A" />
            </TouchableOpacity>
          </View>
        )}

        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const newIndex = Math.round(
              event.nativeEvent.contentOffset.x / SCREEN_WIDTH
            );
            setActiveImageIndex(newIndex);
          }}
        >
          {galleryItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.95}
              onPress={() => setIsFullscreenOpen(true)}
            >
              <Image
                source={item.source}
                style={s.galleryImage}
                resizeMode="cover"
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Carousel Dots */}
        <View style={s.dotsRow}>
          {galleryItems.map((_, idx) => (
            <View
              key={idx}
              style={[s.dot, idx === activeImageIndex && s.dotActive]}
            />
          ))}
        </View>

        {/* Image Counter Badge */}
        <View style={[s.bottomOverlayRow, { justifyContent: 'flex-end' }]}>
          <View style={s.imageCounterBadge}>
            <Text style={s.imageCounterText}>
              {activeImageIndex + 1} / {galleryItems.length}
            </Text>
          </View>
        </View>
      </View>

      {/* Horizontal Thumbnails Strip */}
      <View style={s.bottomThumbnailsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.bottomThumbnailsList}
        >
          {galleryItems.map((thumb, index) => {
            const isActive = index === activeImageIndex;
            return (
              <TouchableOpacity
                key={thumb.id}
                style={[s.bottomThumbCard, isActive && s.bottomThumbCardActive]}
                activeOpacity={0.8}
                onPress={() => handleSelectThumbnail(index)}
              >
                <Image
                  source={thumb.source}
                  style={s.bottomThumbImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Fullscreen Photo Modal */}
      <Modal visible={isFullscreenOpen} transparent animationType="fade">
        <View style={s.fullscreenModal}>
          <TouchableOpacity
            style={[s.fullscreenCloseBtn, { top: Math.max(topInset, 20) + 10 }]}
            onPress={() => setIsFullscreenOpen(false)}
          >
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <Image
            source={currentItem.source}
            style={s.fullscreenImage}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </View>
  );
}
