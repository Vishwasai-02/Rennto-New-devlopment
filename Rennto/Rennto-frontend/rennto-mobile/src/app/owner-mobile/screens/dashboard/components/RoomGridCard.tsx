import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Floor, Room, Tenant } from '../domain/building.types';
import { BUILDING_COLORS } from '../domain/building.constants';
import { floorStyles } from '../css/BuildingFloor.styles';
import { RoomItemCard } from './RoomItemCard';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface RoomGridCardProps {
  floor: Floor;
  onOpenAddTenant: (floor: Floor, roomId: string) => void;
  onOpenTenantsList: (tenants: Tenant[], floor?: Floor, roomId?: string) => void;
}

export const RoomGridCard: React.FC<RoomGridCardProps> = ({
  floor,
  onOpenAddTenant,
  onOpenTenantsList,
}) => {
  const { t } = useLanguage();
  return (
    <View style={floorStyles.roomGridCard}>
      {/* HEADER: LAYERS ICON + FLOOR TITLE & ROOMS COUNT */}
      <View style={floorStyles.roomGridHeader}>
        <View style={floorStyles.roomGridTitleRow}>
          <Ionicons
            name="layers-outline"
            size={20}
            color={BUILDING_COLORS.primary}
          />
          <Text style={floorStyles.roomGridTitle}>{floor.label}</Text>
        </View>

        <Text style={floorStyles.roomGridSubtitle}>
          {floor.rooms.length} {floor.rooms.length === 1 ? (t('room') || 'Room') : (t('rooms') || 'Rooms')}
        </Text>
      </View>

      {/* 2-COLUMN ROOMS GRID */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={floorStyles.roomCardGrid}>
          {floor.rooms.map((room: Room) => (
            <RoomItemCard
              key={room.id}
              room={room}
              onPress={() => {
                const list = Array.isArray(room.tenants) ? room.tenants : [];
                if (list.length > 0) {
                  onOpenTenantsList(list, floor, room.id);
                } else {
                  onOpenAddTenant(floor, room.id);
                }
              }}
              onAddPress={() => onOpenAddTenant(floor, room.id)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default RoomGridCard;
