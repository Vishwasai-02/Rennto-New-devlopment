import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, ScrollView, Alert, RefreshControl, StatusBar, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { propertyApi } from '../../../../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { useSilentLiveSync } from '../../../../../hooks/useSilentLiveSync';
import { useRealtimeEvents } from '../../../../../hooks/useRealtimeEvents';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { styles as s } from './TenantHomeScreen.styles';
import { CategoryType, TabType, FilterState, PropertyItem } from '../types';
import { FilterModal } from './FilterModal';
import { HostelDetailsScreen } from '../HostelDetailsScreen';
import { ApartmentsScreen } from '../ApartmentsScreen';
import { CommercialScreen } from '../CommercialScreen';
import { HostelsScreen } from '../HostelsScreen';
import { HomeHeader } from './HomeHeader';
import { CategorySection } from './CategorySection';
import { PropertyList } from './PropertyList';
import { PropertyDetailsModal } from './PropertyDetailsModal';
import { mapApiPropertyToItem, setCachedPropertyList } from './propertyMapper';
import {
  INITIAL_FILTERS,
  filterAndSortProperties,
  countActiveFilters,
} from './tenantHomeFilterUtils';

// Fixed mapping: Tab to navigation route
const TAB_NAV_ROUTES: Partial<Record<TabType, string>> = {
  Home: 'TenantHome',
  Issues: 'Maintenance',
  Payments: 'TenantPayments',
  Profile: 'Profile',
};

interface TenantHomeScreenProps {
  navigation?: any;
}

let cachedPropertiesInMemory: PropertyItem[] = [];

export function TenantHomeScreen({ navigation }: TenantHomeScreenProps) {
  const { t } = useLanguage();
  useRealtimeEvents({ enabled: true, intervalMs: 5000 });
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('All');
  const [activeTab, setActiveTab] = useState<TabType>('Home');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isHostelDetailsOpen, setIsHostelDetailsOpen] = useState(false);
  const [isHostelsCategoryOpen, setIsHostelsCategoryOpen] = useState(false);
  const [isApartmentsOpen, setIsApartmentsOpen] = useState(false);
  const [isCommercialOpen, setIsCommercialOpen] = useState(false);
  const [properties, setProperties] = useState<PropertyItem[]>(cachedPropertiesInMemory);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<PropertyItem | null>(null);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const isFetchingPropertiesRef = React.useRef(false);

  const fetchRealProperties = useCallback(async () => {
    if (isFetchingPropertiesRef.current) return;
    isFetchingPropertiesRef.current = true;
    try {
      let apiItems: PropertyItem[] = [];

      try {
        const rawList = await propertyApi.listAll();
        if (Array.isArray(rawList)) {
          apiItems = rawList.map(mapApiPropertyToItem);
          cachedPropertiesInMemory = apiItems;
          setCachedPropertyList(apiItems);
        }
      } catch (err) {
        console.warn('Backend properties list error:', err);
      }

      if (apiItems.length > 0 || cachedPropertiesInMemory.length === 0) {
        setProperties(apiItems);
      }
    } catch {
      if (cachedPropertiesInMemory.length === 0) {
        setProperties([]);
      }
    } finally {
      isFetchingPropertiesRef.current = false;
    }
  }, []);

  const isFocused = useIsFocused();

  // Refresh every time screen gains focus (covers mount as well without duplicate calls)
  useFocusEffect(
    useCallback(() => {
      fetchRealProperties();
    }, [fetchRealProperties])
  );

  // Universal WhatsApp-style silent live sync: quietly checks for newly published properties
  // every 8s while the tenant is actively holding / viewing the Home screen
  useSilentLiveSync({
    fetcher: fetchRealProperties,
    intervalMs: 8000,
    isFocused,
    requireAuth: false, // Public property listing does not require login
    enabled: true,
  });

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchRealProperties();
    setIsRefreshing(false);
  };

  // Apply all active filters (category, location, distance, facilities, price, search, sort)
  const filteredProperties = useMemo(
    () => filterAndSortProperties(properties, selectedCategory, searchQuery, filters),
    [properties, selectedCategory, searchQuery, filters]
  );

  const activeFiltersCount = useMemo(
    () => countActiveFilters(filters, selectedCategory),
    [filters, selectedCategory]
  );

  const hasActiveFilters = activeFiltersCount > 0 || searchQuery.trim().length > 0;

  // Object mapping combined with early return
  const handleTabPress = (tab: TabType) => {
    setActiveTab(tab);
    if (!navigation?.navigate) {
      if (tab === 'Issues') {
        Alert.alert(t('issues_and_maintenance'), t('issues_maintenance_alert_desc'));
      } else if (tab === 'Payments') {
        Alert.alert(t('tab_payments'), t('payments_alert_desc'));
      } else if (tab === 'Profile') {
        Alert.alert(t('tab_profile'), t('profile_alert_desc'));
      }
      return;
    }

    const route = TAB_NAV_ROUTES[tab];
    if (route) navigation.navigate(route);
  };

  const handleCategorySelect = (category: CategoryType) => {
    if (category === 'Hostel') {
      if (navigation?.navigate) {
        navigation.navigate('Hostels', { properties });
        return;
      }
      setIsHostelsCategoryOpen(true);
      return;
    }
    if (category === 'Apartment') {
      if (navigation?.navigate) {
        navigation.navigate('Apartments', { properties });
        return;
      }
      setIsApartmentsOpen(true);
      return;
    }
    if (category === 'Commercial') {
      if (navigation?.navigate) {
        navigation.navigate('Commercial', { properties });
        return;
      }
      setIsCommercialOpen(true);
      return;
    }
    setSelectedCategory(category);
  };

  const handlePropertyPress = (property: PropertyItem) => {
    setSelectedProperty(property);

    if (property.category === 'Hostel' || property.type.toLowerCase().includes('hostel')) {
      if (navigation?.navigate) {
        navigation.navigate('HostelDetails', { property });
        return;
      }
      setIsHostelDetailsOpen(true);
      return;
    }

    if (property.category === 'Apartment' || property.type.toLowerCase().includes('apartment')) {
      if (navigation?.navigate) {
        navigation.navigate('Apartments', { property, properties });
        return;
      }
      setIsApartmentsOpen(true);
      return;
    }

    if (property.category === 'Commercial' || property.type.toLowerCase().includes('commercial')) {
      if (navigation?.navigate) {
        navigation.navigate('Commercial', { property, properties });
        return;
      }
      setIsCommercialOpen(true);
      return;
    }

    setIsDetailsOpen(true);
  };

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    setIsFilterOpen(false);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSelectedCategory('All');
    setSearchQuery('');
  };

  const handleContactProperty = (property: PropertyItem) => {
    setIsDetailsOpen(false);
    Alert.alert(
      t('contact_owner'),
      t('call_or_message_regarding_msg', { title: property.title }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('call'), onPress: () => Alert.alert(t('calling_dots'), t('connecting_call_owner')) },
        { text: t('message_btn'), onPress: () => Alert.alert(t('message_sent_title'), t('interest_shared_owner_msg')) },
      ]
    );
  };

  // Early return: Dedicated Hostel Screen navigation
  if (isHostelDetailsOpen && selectedProperty) {
    return (
      <HostelDetailsScreen
        property={selectedProperty}
        onBack={() => setIsHostelDetailsOpen(false)}
        navigation={navigation}
      />
    );
  }

  // Early return: Dedicated Hostels Category Screen navigation
  if (isHostelsCategoryOpen) {
    return (
      <HostelsScreen
        properties={properties}
        onSelectProperty={(property) => {
          setSelectedProperty(property);
          setIsHostelDetailsOpen(true);
        }}
        onBack={() => {
          setIsHostelsCategoryOpen(false);
          setSelectedCategory('All');
        }}
        navigation={navigation}
      />
    );
  }

  // Early return: Dedicated Apartments Screen navigation
  if (isApartmentsOpen) {
    return (
      <ApartmentsScreen
        properties={properties}
        onBack={() => {
          setIsApartmentsOpen(false);
          setSelectedCategory('All');
        }}
        navigation={navigation}
      />
    );
  }

  // Early return: Dedicated Commercial Screen navigation
  if (isCommercialOpen) {
    return (
      <CommercialScreen
        properties={properties}
        onBack={() => {
          setIsCommercialOpen(false);
          setSelectedCategory('All');
        }}
        navigation={navigation}
      />
    );
  }

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in same header theme colors */}
      {isScrolled && (
        <LinearGradient
          colors={['#6818EE', '#992EE2', '#CD4EB7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#6818EE',
            zIndex: 1000,
          }}
          pointerEvents="none"
        />
      )}

      {/* Top overscroll backdrop so pulling down keeps seamless purple */}
      <View
        style={{
          position: 'absolute',
          top: -1000,
          left: 0,
          right: 0,
          height: 1000,
          backgroundColor: '#6818EE',
          zIndex: -1,
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 10 && !isScrolled) {
            setIsScrolled(true);
          } else if (y <= 10 && isScrolled) {
            setIsScrolled(false);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#7C3AED']}
            tintColor="#7C3AED"
            progressViewOffset={statusBarHeight}
          />
        }
      >
        <HomeHeader
          topInset={insets.top}
          selectedCategory={filters.category !== 'All' ? filters.category : selectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenFilter={() => setIsFilterOpen(true)}
          activeFiltersCount={activeFiltersCount}
          onNotificationPress={() => {
            if (navigation?.navigate) {
              navigation.navigate('TenantNotifications');
            } else {
              Alert.alert(t('notifications'), t('no_new_notifications'));
            }
          }}
        />

        <CategorySection
          selectedCategory={filters.category !== 'All' ? filters.category : selectedCategory}
          onSelectCategory={handleCategorySelect}
        />

        <PropertyList
          properties={filteredProperties}
          onSelectProperty={handlePropertyPress}
          onResetCategory={handleResetFilters}
          onResetFilters={handleResetFilters}
          selectedCategory={filters.category !== 'All' ? filters.category : selectedCategory}
          hasActiveFilters={hasActiveFilters}
          activeFiltersCount={activeFiltersCount}
        />
      </ScrollView>

      <FilterModal
        visible={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      <PropertyDetailsModal
        visible={isDetailsOpen}
        property={selectedProperty}
        onClose={() => setIsDetailsOpen(false)}
        onContact={handleContactProperty}
      />
    </View>
  );
}

export default TenantHomeScreen;
