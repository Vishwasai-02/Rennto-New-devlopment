import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { propertyApi } from '../../../../../services/api';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { styles as s } from './HostelsScreen.styles';
import { HostelsScreenProps, HostelFilterState } from './types';
import { HostelFilterModal } from './HostelFilterModal';
import { PropertyItem } from '../types';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { mapApiPropertyToItem, getCachedPropertyList, setCachedPropertyList } from '../TenantHomeScreen/propertyMapper';
import { PropertyCard } from '../components/PropertyCard';
import {
  propertyMatchesLocation,
  doesPropertyMatchSharing,
  propertyHasFacility,
  parseDistanceKm,
  getSearchableLocationText,
} from '../TenantHomeScreen/tenantHomeFilterUtils';

const INITIAL_HOSTEL_FILTERS: HostelFilterState = {
  state: '',
  city: '',
  area: '',
  distance: null,
  sharing: null,
  facilities: [],
  maxPrice: 100000,
  sortBy: 'Recommended',
};

export function HostelsScreen({
  navigation,
  route,
  onBack,
  onSelectProperty,
  properties: propProperties,
}: HostelsScreenProps & { route?: any }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [searchQuery, setSearchQuery] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const initialProperties =
    route?.params?.properties && route.params.properties.length > 0
      ? route.params.properties
      : propProperties && propProperties.length > 0
      ? propProperties
      : getCachedPropertyList();

  const [liveList, setLiveList] = useState<PropertyItem[]>(initialProperties);
  const [isLoading, setIsLoading] = useState<boolean>(initialProperties.length === 0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<HostelFilterState>(INITIAL_HOSTEL_FILTERS);

  useEffect(() => {
    let isMounted = true;
    propertyApi.listAll().then((rawList: any[]) => {
      if (isMounted) {
        if (Array.isArray(rawList)) {
          const mapped = rawList.map(mapApiPropertyToItem);
          setLiveList(mapped);
          setCachedPropertyList(mapped);
        } else if (liveList.length === 0) {
          setLiveList([]);
        }
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) {
        setIsLoading(false);
      }
    });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    const incoming =
      route?.params?.properties && route.params.properties.length > 0
        ? route.params.properties
        : propProperties && propProperties.length > 0
        ? propProperties
        : null;
    if (incoming) {
      setLiveList(incoming);
      setIsLoading(false);
    }
  }, [route?.params?.properties, propProperties]);

  const hostelList = liveList;

  const handleBack = () => {
    if (onBack) return onBack();
    if (navigation?.canGoBack?.()) return navigation.goBack();
    if (navigation?.goBack) return navigation.goBack();
    if (navigation?.navigate) navigation.navigate('TenantHome');
  };

  const filteredHostels = useMemo(() => {
    const list = hostelList.filter((p: any) => {
      // 1. Must be a Hostel / PG category (exclude Apartments & Commercial)
      const catLower = String(p.category || '').toLowerCase();
      const typeLower = String(p.type || '').toLowerCase();
      const stayCatLower = String(p.stayCategory || '').toLowerCase();

      const isApartmentOrCommercial =
        catLower.includes('apartment') ||
        catLower.includes('commercial') ||
        typeLower.includes('apartment') ||
        typeLower.includes('commercial') ||
        stayCatLower.includes('apartment') ||
        stayCatLower.includes('commercial');

      if (isApartmentOrCommercial) {
        return false;
      }

      // 2. Price filter
      const priceVal =
        p.priceValue && !isNaN(Number(p.priceValue)) && Number(p.priceValue) > 0
          ? Number(p.priceValue)
          : Number(p.basicRent) || 0;
      if (filters.maxPrice < 100000 && priceVal > 0 && priceVal > filters.maxPrice) {
        return false;
      }

      // 3. Location filter (State, City, Area)
      if (!propertyMatchesLocation(p, filters.state, filters.city, filters.area)) {
        return false;
      }

      // 4. Near By Distance filter
      const maxDistanceKm = parseDistanceKm(filters.distance);
      if (maxDistanceKm !== null) {
        const itemKm = parseDistanceKm(p.distance);
        if (itemKm !== null && itemKm > maxDistanceKm) {
          return false;
        }
      }

      // 5. Sharings filter (1, 2, 3, 4 Sharings)
      if (filters.sharing) {
        const itemSharings: string[] = p.sharings || [];
        const hasSharing = doesPropertyMatchSharing(itemSharings, filters.sharing);
        if (!hasSharing) return false;
      }

      // 6. Facilities filter
      if (filters.facilities.length > 0) {
        const hasAllFacilities = filters.facilities.every((reqFac) =>
          propertyHasFacility(p.facilities, reqFac)
        );
        if (!hasAllFacilities) return false;
      }

      // 7. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const locationText = getSearchableLocationText(p);
        const matchesTitle = p.title?.toLowerCase().includes(q);
        const matchesLocation = locationText.includes(q);
        const matchesPrice = p.price?.toLowerCase().includes(q);
        const matchesSharing = (p.sharings || []).some((sh: string) => sh.toLowerCase().includes(q));
        if (!matchesTitle && !matchesLocation && !matchesPrice && !matchesSharing) return false;
      }

      return true;
    });

    // Sort
    if (filters.sortBy === 'Price: Low to High') {
      list.sort((a: any, b: any) => {
        const valA = a.priceValue || a.basicRent || 0;
        const valB = b.priceValue || b.basicRent || 0;
        return valA - valB;
      });
    } else if (filters.sortBy === 'Price: High to Low') {
      list.sort((a: any, b: any) => {
        const valA = a.priceValue || a.basicRent || 0;
        const valB = b.priceValue || b.basicRent || 0;
        return valB - valA;
      });
    } else if (filters.sortBy === 'Nearest First') {
      list.sort((a: any, b: any) => {
        const dA = parseDistanceKm(a.distance) ?? Number.MAX_SAFE_INTEGER;
        const dB = parseDistanceKm(b.distance) ?? Number.MAX_SAFE_INTEGER;
        return dA - dB;
      });
    }

    return list;
  }, [hostelList, filters, searchQuery]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.state) count++;
    if (filters.city) count++;
    if (filters.area) count++;
    if (filters.distance) count++;
    if (filters.sharing) count++;
    if (filters.facilities.length > 0) count += filters.facilities.length;
    if (filters.maxPrice < 100000) count++;
    if (filters.sortBy && filters.sortBy !== 'Recommended') count++;
    return count;
  }, [filters]);

  const handleFilterPress = () => {
    setIsFilterOpen(true);
  };

  const handleApplyFilters = (newFilters: HostelFilterState) => {
    setFilters(newFilters);
    setIsFilterOpen(false);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_HOSTEL_FILTERS);
  };

  const handleHostelPress = (item: PropertyItem) => {
    if (onSelectProperty) {
      onSelectProperty(item);
      return;
    }
    if (navigation?.navigate) {
      navigation.navigate('HostelDetails', { property: item });
    }
  };

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in purple theme (#8B5CF6) */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#8B5CF6',
            zIndex: 1000,
          }}
        />
      )}

      {/* Top Purple Header */}
      <View
        style={[
          s.headerWrapper,
          { paddingTop: Math.max(insets.top, 16) + 6 },
        ]}
      >
        <TouchableOpacity
          style={s.backButton}
          onPress={handleBack}
          activeOpacity={0.75}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={s.headerContentRow}>
          <View style={s.headerTextCol}>
            <Text style={s.headerTitle}>{t('hostels_title') || 'Hostels'}</Text>
            <Text style={s.headerSubtitle}>{t('hostels_subtitle') || 'Affordable & Comfortable'}</Text>
          </View>
          <Image
            source={require('../../../../../../assets/images/hostelLogo.png')}
            style={s.headerBuildingImage}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* Floating Search Bar overlapping header */}
      <View style={s.searchBarContainer}>
        <Ionicons name="search-outline" size={20} color="#94A3B8" />
        <TextInput
          style={s.searchInput}
          placeholder={t('search_hostel_placeholder') || 'Search location, property or...'}
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <View style={s.searchDivider} />
        <TouchableOpacity
          style={s.filterButton}
          onPress={handleFilterPress}
          activeOpacity={0.7}
        >
          <Ionicons name="options-outline" size={18} color="#8B5CF6" />
          <Text style={s.filterText}>
            {activeFiltersCount > 0 ? `${t('filter') || 'Filter'} (${activeFiltersCount})` : (t('filter') || 'Filter')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content Area */}
      <ScrollView
        style={s.contentScroll}
        contentContainerStyle={[
          s.contentContainer,
          filteredHostels.length === 0 && { justifyContent: 'center' },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 10 && !isScrolled) {
            setIsScrolled(true);
          } else if (y <= 10 && isScrolled) {
            setIsScrolled(false);
          }
        }}
      >
        <Text style={s.sectionTitle}>{t('popular_hostels') || 'Popular Hostels'}</Text>

        {isLoading ? (
          <View style={s.loadingContainer}>
            <ActivityIndicator size="small" color="#8B5CF6" />
          </View>
        ) : filteredHostels.length === 0 ? (
          <View style={s.emptyStateWrap}>
            <Image
              source={require('../../../../../../assets/images/searching_properties_empty.png')}
              style={s.emptyStateImage}
              resizeMode="contain"
            />
            <Text style={s.emptyStateText}>{t('no_hostels_found') || 'No hostels found'}</Text>
          </View>
        ) : (
          filteredHostels.map((item: any) => (
            <PropertyCard
              key={item.id}
              property={item}
              onPress={handleHostelPress}
              activeSharingFilter={filters.sharing}
            />
          ))
        )}
      </ScrollView>

      <HostelFilterModal
        visible={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />
    </View>
  );
}
