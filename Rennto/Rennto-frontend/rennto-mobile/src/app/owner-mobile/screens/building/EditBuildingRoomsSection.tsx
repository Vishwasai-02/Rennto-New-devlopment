import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '../../../../utils/LanguageContext';
import { localizeFloorText } from '../../../../utils/translations/domainLabels';
import { Floor, Room } from '../dashboard/domain/building.types';
import styles from './OwnerEditBuildingScreen.styles';

interface EditBuildingRoomsSectionProps {
  floors: Floor[];
  activeFloorIndex: number;
  currentFloor?: Floor;
  onSelectFloor: (index: number) => void;
  onRemoveFloor: (floor: Floor) => void;
  onRoomPress: (room: Room) => void;
  onRemoveRoom: (room: Room) => void;
}

export const EditBuildingRoomsSection: React.FC<EditBuildingRoomsSectionProps> = ({
  floors,
  activeFloorIndex,
  currentFloor,
  onSelectFloor,
  onRemoveFloor,
  onRoomPress,
  onRemoveRoom,
}) => {
  const { t } = useLanguage();
  const roomPairs: Room[][] = [];
  if (currentFloor) {
    for (let i = 0; i < currentFloor.rooms.length; i += 2) {
      roomPairs.push(currentFloor.rooms.slice(i, i + 2));
    }
  }

  return (
    <View style={styles.mainTwoColumnRow}>
      {/* Left Vertical Sidebar (F1, F2, F3, F4, (+) ) */}
      <View style={styles.floorSidebar}>
        {floors.map((floor, index) => {
          const isActive = activeFloorIndex === index;
          return (
            <TouchableOpacity
              key={floor.id}
              style={[
                styles.floorCircle,
                isActive && styles.floorCircleActive,
              ]}
              onPress={() => onSelectFloor(index)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.floorCircleText,
                  isActive && styles.floorCircleTextActive,
                ]}
              >
                F{floor.floorNo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Right Floor Content Card */}
      {currentFloor && (
        <View style={styles.floorContentCard}>
          {/* Floor Header: Layers Icon + Floor 1 + 4 Rooms | [Trash Can] */}
          <View style={styles.floorCardHeader}>
            <View style={styles.floorHeaderLeft}>
              <MaterialCommunityIcons
                name="layers-triple-outline"
                size={20}
                color="#6C2BD9"
              />
              <Text style={styles.floorHeaderTitle}>
                {localizeFloorText(currentFloor.label, t)}
              </Text>
              <Text style={styles.floorHeaderRoomsCount}>
                {t('rooms_count_short', { count: String(currentFloor.rooms.length) })}
              </Text>
            </View>

            <View style={styles.floorHeaderRight}>
              {/* Remove Floor Trash Can */}
              <TouchableOpacity
                style={styles.deleteFloorIconBtn}
                onPress={() => onRemoveFloor(currentFloor)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Delete Floor"
              >
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Rooms Grid: strictly side-by-side rows (Row 1: 101 & 102, Row 2: 103 & 104, etc.) */}
          <View style={styles.roomsContainer}>
            {roomPairs.map((pair, rowIdx) => (
              <View key={`room-row-${rowIdx}`} style={styles.roomRow}>
                {pair.map((room) => {
                  const occupantsCount = room.tenants.length;
                  const isAc = Boolean(
                    room.isAc === true ||
                    room.acType === 'AC' ||
                    (room as any).ac === true ||
                    String(room.acType || '').toUpperCase() === 'AC'
                  );

                  return (
                    <View key={room.id} style={styles.roomCardWrapper}>
                      <TouchableOpacity
                        style={styles.roomCard}
                        activeOpacity={0.85}
                        onPress={() => onRoomPress(room)}
                      >
                        {/* Top Row: [101] badge & Trash icon */}
                        <View style={styles.roomCardTopRow}>
                          <View style={styles.roomNoBadge}>
                            <Text style={styles.roomNoBadgeText}>{room.label}</Text>
                          </View>

                          {/* Remove Room Trash Can */}
                          <TouchableOpacity
                            style={styles.deleteRoomIconBtn}
                            onPress={() => onRemoveRoom(room)}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessibilityLabel={`Delete Room ${room.label}`}
                          >
                            <Ionicons name="trash-outline" size={16} color="#CBD5E1" />
                          </TouchableOpacity>
                        </View>

                        {/* AC Badge Row */}
                        <View style={styles.acBadgeRow}>
                          <View style={[styles.acBadge, isAc ? styles.acBadgeActive : styles.nonAcBadge]}>
                            <MaterialCommunityIcons
                              name={isAc ? 'air-conditioner' : 'fan'}
                              size={11}
                              color={isAc ? '#6C2BD9' : '#64748B'}
                            />
                            <Text style={[styles.acBadgeText, isAc ? styles.acBadgeTextActive : styles.nonAcBadgeText]}>
                              {isAc ? t('ac_label') : t('non_ac_label')}
                            </Text>
                          </View>
                        </View>

                        {/* Beds Row: Bed Icon + X Beds */}
                        <View style={styles.roomBedsRow}>
                          <Ionicons name="bed-outline" size={14} color="#64748B" />
                          <Text style={styles.roomBedsText}>
                            {t('beds_count_label', { count: String(room.beds) })}
                          </Text>
                        </View>

                        {/* Occupancy Pill: 0/X Occ */}
                        <View style={styles.occupancyPill}>
                          <Text style={styles.occupancyPillText}>
                            {t('occ_ratio', {
                              occupied: String(occupantsCount),
                              total: String(room.beds),
                            })}
                          </Text>
                        </View>

                        {/* Bottom Link: Manage beds > */}
                        <View style={styles.manageBedsLink}>
                          <Text style={styles.manageBedsLinkText}>{t('manage_beds')}</Text>
                          <Ionicons name="chevron-forward" size={12} color="#6C2BD9" />
                        </View>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {/* If odd count in this row, fill the second column with an invisible placeholder to keep half width without any dotted border */}
                {pair.length === 1 && (
                  <View style={styles.roomCardWrapper} />
                )}
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};
