import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Floor } from '../domain/building.types';
import { floorStyles } from '../css/BuildingFloor.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface FloorSidebarProps {
  floors: Floor[];
  activeFloorIndex: number;
  onSelectFloor: (index: number) => void;
}

export const FloorSidebar: React.FC<FloorSidebarProps> = ({
  floors,
  activeFloorIndex,
  onSelectFloor,
}) => {
  const { t } = useLanguage();
  return (
    <View style={floorStyles.floorSidebarCard}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 4, alignItems: 'center' }}
      >
        {floors.map((floor, idx) => {
          const isActive = activeFloorIndex === idx;
          return (
            <TouchableOpacity
              key={floor.id}
              onPress={() => onSelectFloor(idx)}
              style={[
                floorStyles.floorSidebarPill,
                isActive && floorStyles.floorSidebarPillActive,
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  floorStyles.floorSidebarPillText,
                  isActive && floorStyles.floorSidebarPillTextActive,
                ]}
              >
                {t('floor_short')}{floor.floorNo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default FloorSidebar;
