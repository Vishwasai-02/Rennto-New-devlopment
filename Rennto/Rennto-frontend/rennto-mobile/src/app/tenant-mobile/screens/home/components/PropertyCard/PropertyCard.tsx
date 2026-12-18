import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PropertyItem } from '../../types';
import { styles as s } from './PropertyCard.styles';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import {
  localizeDistanceDisplay,
  localizePriceDisplay,
  localizeSharingText,
} from '../../../../../../utils/translations/domainLabels';

export interface PropertyCardProps {
  property: PropertyItem;
  onPress: (property: PropertyItem) => void;
  activeSharingFilter?: string | null;
  style?: StyleProp<ViewStyle>;
  showSharings?: boolean;
}

export function PropertyCard({
  property,
  onPress,
  activeSharingFilter,
  style,
  showSharings = true,
}: PropertyCardProps) {
  const { t } = useLanguage();
  const getImageSource = () => {
    if (typeof property.image === 'string' && property.image.trim()) {
      return { uri: property.image };
    }
    if (property.image?.uri) {
      return property.image;
    }
    if (typeof property.coverImage === 'string' && property.coverImage.trim()) {
      return { uri: property.coverImage };
    }
    if (property.image) {
      return property.image;
    }
    return require('../../../../../../../assets/images/property_hostel_banner.jpg');
  };

  const sharings =
    showSharings && property.sharings && property.sharings.length > 0
      ? property.sharings.slice(0, 3)
      : [];

  return (
    <TouchableOpacity
      style={[s.propertyCard, style]}
      activeOpacity={0.9}
      onPress={() => onPress(property)}
    >
      <View style={s.propertyImageContainer}>
        <Image
          source={getImageSource()}
          style={s.propertyBannerImage}
          resizeMode="cover"
        />
      </View>
      <View style={s.propertyCardContent}>
        <View style={s.propertyHeaderRow}>
          <Text style={s.propertyTitle} numberOfLines={1} ellipsizeMode="tail">
            {property.title}
          </Text>
        </View>

        <Text style={s.propertyAddress} numberOfLines={1} ellipsizeMode="tail">
          {property.address}
        </Text>

        {sharings.length > 0 && (
          <View style={s.propertySharingsRow}>
            {sharings.map((sh: string) => {
              const isMatch = activeSharingFilter?.toLowerCase() === sh.toLowerCase();
              return (
                <View
                  key={sh}
                  style={[s.sharingPill, isMatch && s.sharingPillMatch]}
                >
                  <Ionicons
                    name="bed-outline"
                    size={9}
                    color={isMatch ? '#7C3AED' : '#64748B'}
                  />
                  <Text
                    style={[s.sharingPillText, isMatch && s.sharingPillTextMatch]}
                  >
                    {localizeSharingText(sh, t)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={s.propertyPriceRow}>
          <Text style={s.propertyPrice}>{localizePriceDisplay(property.price, t)}</Text>
          <Text style={s.propertyDistance}>{localizeDistanceDisplay(property.distance, t)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

