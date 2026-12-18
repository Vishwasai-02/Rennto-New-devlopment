import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FilterMode } from '../domain/building.types';
import { BUILDING_COLORS } from '../domain/building.constants';
import { statsStyles } from '../css/BuildingStats.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface StatsOverviewProps {
  totalBeds: number;
  occupiedBeds: number;
  vacantBeds: number;
  filterMode: FilterMode;
  onToggleFilter: (mode: FilterMode) => void;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  totalBeds,
  occupiedBeds,
  vacantBeds,
  filterMode,
  onToggleFilter,
}) => {
  const { t } = useLanguage();
  return (
    <View style={statsStyles.premiumStatsRow}>
      {/* 1. TOTAL BEDS CARD */}
      <TouchableOpacity
        onPress={() => onToggleFilter('all')}
        style={[
          statsStyles.statsCardPremium,
          filterMode === 'all' && [
            statsStyles.statsCardActive,
            {
              backgroundColor: BUILDING_COLORS.primaryBg,
              borderColor: BUILDING_COLORS.purpleBorder,
              shadowColor: BUILDING_COLORS.primary,
            },
          ],
        ]}
        activeOpacity={0.7}
      >
        <View
          style={[
            statsStyles.statsIconBox,
            { backgroundColor: 'rgba(108, 43, 217, 0.1)' },
          ]}
        >
          <Ionicons name="apps" size={18} color={BUILDING_COLORS.primary} />
        </View>
        <Text style={statsStyles.statsNumber}>{totalBeds}</Text>
        <Text style={statsStyles.statsLabel}>{t('total_beds') || 'Total Beds'}</Text>
      </TouchableOpacity>

      {/* 2. BEDS OCCUPIED CARD */}
      <TouchableOpacity
        onPress={() => onToggleFilter('occupied')}
        style={[
          statsStyles.statsCardPremium,
          filterMode === 'occupied' && [
            statsStyles.statsCardActive,
            {
              backgroundColor: BUILDING_COLORS.successBg,
              borderColor: '#CFEEDA',
              shadowColor: BUILDING_COLORS.success,
            },
          ],
        ]}
        activeOpacity={0.7}
      >
        <View
          style={[
            statsStyles.statsIconBox,
            { backgroundColor: 'rgba(34, 197, 94, 0.12)' },
          ]}
        >
          <Ionicons name="people" size={18} color={BUILDING_COLORS.success} />
        </View>
        <Text style={statsStyles.statsNumber}>{occupiedBeds}</Text>
        <Text style={statsStyles.statsLabel}>{t('beds_occupied') || 'Beds Occupied'}</Text>
      </TouchableOpacity>

      {/* 3. BEDS VACANT CARD */}
      <TouchableOpacity
        onPress={() => onToggleFilter('empty')}
        style={[
          statsStyles.statsCardPremium,
          filterMode === 'empty' && [
            statsStyles.statsCardActive,
            {
              backgroundColor: BUILDING_COLORS.errorBg,
              borderColor: '#E5BABA',
              shadowColor: BUILDING_COLORS.error,
            },
          ],
        ]}
        activeOpacity={0.7}
      >
        <View
          style={[
            statsStyles.statsIconBox,
            { backgroundColor: 'rgba(239, 68, 68, 0.12)' },
          ]}
        >
          <Ionicons name="home" size={18} color={BUILDING_COLORS.error} />
        </View>
        <Text style={statsStyles.statsNumber}>{vacantBeds}</Text>
        <Text style={statsStyles.statsLabel}>{t('beds_vacant') || 'Beds Vacant'}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default StatsOverview;
