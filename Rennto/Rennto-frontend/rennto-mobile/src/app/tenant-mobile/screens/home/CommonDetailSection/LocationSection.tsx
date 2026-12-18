import React from 'react';
import { View, Text, TouchableOpacity, Image, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './LocationSection.styles';
import { LocationSectionProps } from './types';
import { HOSTEL_LOCATION_DETAILS } from '../HostelDetailsScreen/hostel.data';
import { useLanguage } from '../../../../../utils/LanguageContext';

const DEFAULT_MAP_IMAGE = require('../../../../../../assets/images/map.png');

export function LocationSection({
  address = HOSTEL_LOCATION_DETAILS.address,
  title = 'Gbahostel',
  mapImage = DEFAULT_MAP_IMAGE,
  onOpenMap,
}: LocationSectionProps) {
  const { t } = useLanguage();
  const handleOpenMaps = () => {
    if (onOpenMap) {
      onOpenMap();
      return;
    }
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address
    )}`;
    Linking.openURL(url).catch(() => {
      Alert.alert(t('map_location_title'), address);
    });
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.headerRow}>
        <Text style={s.title}>{t('location_on_map')}</Text>
      </View>

      {/* Realistic Visual Map View with map.png */}
      <TouchableOpacity
        style={s.mapCanvas}
        activeOpacity={0.92}
        onPress={handleOpenMaps}
      >
        <Image
          source={mapImage}
          style={s.mapImage}
          resizeMode="cover"
        />

        {/* Center Location Pin with Callout Bubble */}
        <View style={s.pinWrapper}>
          <View style={s.pinCallout}>
            <Text style={s.pinCalloutText}>{title} • 4.8 ★</Text>
          </View>
          <View style={s.pinCalloutArrow} />
        </View>

        {/* Map Overlays: Compass */}
        <View style={s.compassBadge}>
          <Ionicons name="compass" size={18} color="#475569" />
        </View>

        {/* Map Overlays: Zoom Controls */}
        <View style={s.zoomControls}>
          <View style={[s.zoomBtn, s.zoomBtnBorder]}>
            <Ionicons name="add" size={16} color="#334155" />
          </View>
          <View style={s.zoomBtn}>
            <Ionicons name="remove" size={16} color="#334155" />
          </View>
        </View>

        {/* Map Bottom Bar */}
        <View style={s.mapBottomBar}>
          <Ionicons name="navigate-outline" size={14} color="#FFFFFF" />
          <Text style={s.mapBottomBarText}>{t('tap_open_google_maps')}</Text>
        </View>
      </TouchableOpacity>

      {/* Address Details & Get Directions */}
      <View style={s.addressCard}>
        <View style={s.addressRow}>
          <Ionicons name="location" size={18} color="#7C3AED" />
          <Text style={s.addressText}>{address}</Text>
        </View>

        <TouchableOpacity
          style={s.directionsButton}
          activeOpacity={0.85}
          onPress={handleOpenMaps}
        >
          <Ionicons name="navigate" size={16} color="#7C3AED" />
          <Text style={s.directionsButtonText}>{t('get_directions')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default LocationSection;
