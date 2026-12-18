import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { homeHeaderStyles as s } from './HomeHeader.styles';
import { CategoryType } from '../types';
import { useLanguage } from '../../../../../utils/LanguageContext';

export interface HomeHeaderProps {
  topInset: number;
  selectedCategory: CategoryType;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onOpenFilter: () => void;
  onNotificationPress: () => void;
  activeFiltersCount?: number;
}

export function HomeHeader({
  topInset,
  selectedCategory,
  searchQuery,
  onSearchChange,
  onOpenFilter,
  onNotificationPress,
  activeFiltersCount = 0,
}: HomeHeaderProps) {
  const { t } = useLanguage();
  const statusPaddingTop = topInset + (Platform.OS === 'android' ? 14 : 8);

  const getCategorySubtitle = (cat: CategoryType): string => {
    switch (cat) {
      case 'Hostel':
        return t('subtitle_hostel') || 'Hostels & shared stays near you';
      case 'Apartment':
        return t('subtitle_apartment') || 'Flats, apartments & suites near you';
      case 'Commercial':
        return t('subtitle_commercial') || 'Commercial & workspace units near you';
      case 'All':
      default:
        return t('subtitle_all') || 'Hostels, Apartments &\nCommercial spaces near you';
    }
  };

  const heroSubtitle = getCategorySubtitle(selectedCategory);

  return (
    <View style={s.headerWrapper}>
      <ImageBackground
        source={require('../../../../../../assets/images/tenantBackground1.jpg')}
        style={[s.headerBackground, { paddingTop: statusPaddingTop }]}
        imageStyle={s.headerBackgroundImage}
        resizeMode="cover"
      >
        <View style={s.topBar}>
          <TouchableOpacity
            style={s.bellButton}
            activeOpacity={0.8}
            onPress={onNotificationPress}
          >
            <Ionicons name="notifications" size={19} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={s.heroContentRow}>
          <View style={s.heroTextLeft}>
            <Text style={s.heroTitle}>{t('find_your_perfect_space') || 'Find Your\nPerfect Space'}</Text>
            <Text style={s.heroSubtitle}>{heroSubtitle}</Text>
          </View>
        </View>

        <View style={s.searchBarContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#9CA3AF"
            style={{ marginLeft: 4 }}
          />
          <TextInput
            style={s.searchInput}
            placeholder={t('search_placeholder') || 'Search location, property...'}
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={onSearchChange}
          />
          <View style={s.searchDivider} />
          <TouchableOpacity
            style={[
              s.filterIconButton,
              activeFiltersCount > 0 && s.filterIconButtonActive,
            ]}
            activeOpacity={0.8}
            onPress={onOpenFilter}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={activeFiltersCount > 0 ? '#FFFFFF' : '#7C3AED'}
            />
            {activeFiltersCount > 0 && (
              <View style={s.filterBadge}>
                <Text style={s.filterBadgeText}>
                  {activeFiltersCount > 9 ? '9+' : activeFiltersCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}

