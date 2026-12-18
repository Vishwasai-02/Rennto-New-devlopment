import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ViewMode } from '../domain/building.types';
import { BUILDING_COLORS } from '../domain/building.constants';
import { statsStyles } from '../css/BuildingStats.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onSelectViewMode: (mode: ViewMode) => void;
}

export const ViewModeToggle: React.FC<ViewModeToggleProps> = ({
  viewMode,
  onSelectViewMode,
}) => {
  const { t } = useLanguage();
  return (
    <View style={statsStyles.segmentedControlCenterRow}>
      <View style={statsStyles.toggleContainerCentered}>
        {/* FLOOR VIEW BUTTON */}
        <TouchableOpacity
          onPress={() => onSelectViewMode('floor')}
          style={[
            statsStyles.toggleBtnMinimal,
            statsStyles.toggleBtnDivider,
            viewMode === 'floor' && statsStyles.toggleBtnMinimalActive,
          ]}
          activeOpacity={0.7}
        >
          <Ionicons
            name="business-outline"
            size={16}
            color={BUILDING_COLORS.primary}
            style={{ marginRight: 6 }}
          />
          <Text style={statsStyles.toggleTextMinimal}>{t('floor_view') || 'Floor View'}</Text>
        </TouchableOpacity>

        {/* LIST VIEW BUTTON */}
        <TouchableOpacity
          onPress={() => onSelectViewMode('list')}
          style={[
            statsStyles.toggleBtnMinimal,
            viewMode === 'list' && statsStyles.toggleBtnMinimalActive,
          ]}
          activeOpacity={0.7}
        >
          <Ionicons
            name="list-outline"
            size={16}
            color={BUILDING_COLORS.primary}
            style={{ marginRight: 6 }}
          />
          <Text style={statsStyles.toggleTextMinimal}>{t('list_view') || 'List View'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ViewModeToggle;
