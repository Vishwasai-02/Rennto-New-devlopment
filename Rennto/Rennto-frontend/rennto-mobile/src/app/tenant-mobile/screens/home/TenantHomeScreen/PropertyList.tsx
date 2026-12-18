import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { styles as s } from './TenantHomeScreen.styles';
import { PropertyItem } from '../types';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { PropertyCard } from '../components/PropertyCard';

export { PropertyCard };

export function EmptyPropertiesState({
  onResetCategory,
  onResetFilters,
  hasCategoryFilter,
  hasActiveFilters,
}: {
  onResetCategory: () => void;
  onResetFilters?: () => void;
  hasCategoryFilter?: boolean;
  hasActiveFilters?: boolean;
}) {
  const { t } = useLanguage();
  const isFiltered = Boolean(hasActiveFilters || hasCategoryFilter);
  const handleReset = onResetFilters || onResetCategory;

  return (
    <View style={s.emptyStateContainer}>
      <Image
        source={require('../../../../../../assets/images/searching_properties_empty.png')}
        style={s.emptyStateImage}
        resizeMode="contain"
      />
      <Text style={s.emptyStateText}>
        {isFiltered
          ? t('no_properties_found') || 'No Properties Found'
          : t('no_properties_available') || 'No Properties Available'}
      </Text>
      <Text style={s.emptyStateSubtext}>
        {isFiltered
          ? 'No properties match your applied filters. Reset filters to view all hostels and properties.'
          : 'Verified properties listed by owners will appear here for booking.'}
      </Text>
      {isFiltered && (
        <TouchableOpacity
          style={s.emptyStateButton}
          onPress={handleReset}
          activeOpacity={0.82}
        >
          <Text style={s.emptyStateButtonText}>
            {t('reset_filters') && t('reset_filters') !== 'reset_filters'
              ? t('reset_filters')
              : 'Reset Filters'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function PropertyList({
  properties,
  onSelectProperty,
  onResetCategory,
  onResetFilters,
  selectedCategory,
  hasActiveFilters,
  activeFiltersCount = 0,
}: {
  properties: PropertyItem[];
  onSelectProperty: (property: PropertyItem) => void;
  onResetCategory: () => void;
  onResetFilters?: () => void;
  selectedCategory?: string;
  hasActiveFilters?: boolean;
  activeFiltersCount?: number;
}) {
  const { t } = useLanguage();
  const isFiltered = Boolean(
    hasActiveFilters || (selectedCategory && selectedCategory !== 'All')
  );
  const handleReset = onResetFilters || onResetCategory;

  if (properties.length === 0) {
    return (
      <EmptyPropertiesState
        onResetCategory={onResetCategory}
        onResetFilters={handleReset}
        hasCategoryFilter={Boolean(selectedCategory && selectedCategory !== 'All')}
        hasActiveFilters={isFiltered}
      />
    );
  }

  return (
    <View style={s.listingsSection}>
      {properties.map((prop) => (
        <PropertyCard key={prop.id} property={prop} onPress={onSelectProperty} />
      ))}
    </View>
  );
}
