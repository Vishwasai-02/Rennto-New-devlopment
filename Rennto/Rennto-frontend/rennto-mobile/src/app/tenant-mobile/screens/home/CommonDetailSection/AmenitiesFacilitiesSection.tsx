import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './AmenitiesFacilitiesSection.styles';
import { AmenitiesFacilitiesSectionProps } from './types';
import { AMENITIES } from '../HostelDetailsScreen/hostel.data';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeFacilityName,
  localizeFacilitySubtitle,
} from '../../../../../utils/translations/domainLabels';

const FACILITY_MAP: Record<string, { sub: string; icon: keyof typeof Ionicons.glyphMap }> = {
  wifi: { sub: 'Unlimited high-speed', icon: 'wifi-outline' },
  mess: { sub: '3 Meals daily included', icon: 'restaurant-outline' },
  food: { sub: 'Fresh daily meals', icon: 'restaurant-outline' },
  laundry: { sub: 'Washing machines available', icon: 'shirt-outline' },
  ac: { sub: 'Air conditioned rooms', icon: 'snow-outline' },
  parking: { sub: 'Covered vehicle parking', icon: 'bicycle-outline' },
  gym: { sub: 'Fitness & workout equipment', icon: 'barbell-outline' },
  cctv: { sub: '24/7 Surveillance cameras', icon: 'videocam-outline' },
  security: { sub: '24/7 Security guard on-site', icon: 'shield-checkmark-outline' },
  power: { sub: '24/7 Heavy generator backup', icon: 'flash-outline' },
  'power backup': { sub: '24/7 Heavy generator backup', icon: 'flash-outline' },
  lift: { sub: 'Elevator access all floors', icon: 'swap-vertical-outline' },
  elevator: { sub: 'Elevator access all floors', icon: 'swap-vertical-outline' },
  geyser: { sub: 'Hot water in every bathroom', icon: 'water-outline' },
  water: { sub: 'RO purified drinking water', icon: 'beaker-outline' },
  cleaning: { sub: 'Daily housekeeping included', icon: 'sparkles-outline' },
  housekeeping: { sub: 'Daily housekeeping included', icon: 'sparkles-outline' },
};

export function AmenitiesFacilitiesSection({
  customAmenities,
  facilities,
}: AmenitiesFacilitiesSectionProps) {
  const { t } = useLanguage();
  let list = customAmenities;
  if (!list && facilities && facilities.length > 0) {
    list = facilities.map((fac) => {
      const key = fac.toLowerCase().trim();
      const meta = FACILITY_MAP[key] || { sub: 'Included facility', icon: 'checkmark-circle-outline' };
      return {
        name: fac,
        sub: meta.sub,
        icon: meta.icon,
      };
    });
  }
  if (!list || list.length === 0) {
    list = AMENITIES;
  }

  return (
    <View style={s.container}>
      <View style={s.headerRow}>
        <Text style={s.title}>{t('amenities_and_facilities')}</Text>
        <View style={s.countPill}>
          <Text style={s.countText}>{t('included_count', { count: String(list.length) })}</Text>
        </View>
      </View>

      <View style={s.grid}>
        {list.map((amenity, index) => (
          <View key={index} style={s.itemCard}>
            <View style={s.iconBox}>
              <Ionicons name={amenity.icon} size={18} color="#7C3AED" />
            </View>
            <View style={s.itemTextCol}>
              <Text style={s.itemName} numberOfLines={1}>
                {localizeFacilityName(amenity.name, t)}
              </Text>
              <Text style={s.itemSub} numberOfLines={1}>
                {localizeFacilitySubtitle(amenity.name, amenity.sub, t)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
