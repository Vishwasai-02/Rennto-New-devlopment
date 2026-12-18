import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { RoomCard, RoomData } from './RoomCard';
import { useLanguage } from '../../../../../utils/LanguageContext';

export { RoomData };

export interface FloorData {
  id: string;
  floorNumber: number;
  label: string;
  rooms: RoomData[];
}

interface FloorCardProps {
  floor: FloorData;
  totalFloors: number;
  cardHeight: number;
  onAddBed: (floorId: string, roomId: string) => void;
  onRemoveBed: (floorId: string, roomId: string) => void;
  onToggleBed: (floorId: string, roomId: string, bedIndex: number) => void;
  onAddRoom?: (floorId: string) => void;
}

/* Micro Vector Layers Icon */
const LayersIcon = () => (
  <View style={floorCardStyles.layersIconWrap}>
    <View style={[floorCardStyles.layerSlice, { top: 0 }]} />
    <View style={[floorCardStyles.layerSlice, { top: 4.5 }]} />
    <View style={[floorCardStyles.layerSlice, { top: 9 }]} />
  </View>
);

export const FloorCard: React.FC<FloorCardProps> = ({
  floor,
  totalFloors,
  cardHeight,
  onAddBed,
  onRemoveBed,
  onToggleBed,
  onAddRoom,
}) => {
  const { t } = useLanguage();
  const totalFloorBeds = floor.rooms.reduce((acc, r) => acc + r.beds, 0);
  const occupiedFloorBeds = floor.rooms.reduce((acc, r) => acc + r.occupied, 0);

  return (
    <View style={[floorCardStyles.cardContainer, { height: cardHeight }]}>
      {/* HEADER ROW */}
      <View style={floorCardStyles.cardHeader}>
        <View style={floorCardStyles.titleWrap}>
          <LayersIcon />
          <Text style={floorCardStyles.titleText}>{t('floor')} {floor.floorNumber}</Text>
        </View>

        <View style={floorCardStyles.headerRight}>
          <Text style={floorCardStyles.roomsCountText}>{floor.rooms.length} {t('rooms')}</Text>
          <View style={floorCardStyles.scrollIndicator}>
            <Text style={floorCardStyles.scrollHintText}>
              ⇅ {floor.floorNumber}/{totalFloors}
            </Text>
          </View>
        </View>
      </View>

      {/* QUICK FLOOR OCCUPANCY STAT BAR */}
      <View style={floorCardStyles.floorStatsBar}>
        <Text style={floorCardStyles.floorStatsText}>
          {t('capacity_colon')} <Text style={floorCardStyles.boldText}>{totalFloorBeds} {t('beds_word')}</Text> •{' '}
          {t('occupied')}: <Text style={floorCardStyles.greenText}>{occupiedFloorBeds}</Text> •{' '}
          {t('vacant')}: <Text style={floorCardStyles.purpleText}>{totalFloorBeds - occupiedFloorBeds}</Text>
        </Text>
      </View>

      {/* RESPONSIVE SCROLLABLE ROOMS GRID */}
      <ScrollView
        style={floorCardStyles.roomsScroll}
        contentContainerStyle={floorCardStyles.roomsScrollContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        <View style={floorCardStyles.roomsGrid}>
          {floor.rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              floorId={floor.id}
              onAddBed={onAddBed}
              onRemoveBed={onRemoveBed}
              onToggleBed={onToggleBed}
              width="100%"
            />
          ))}

          {/* QUICK ADD ROOM BUTTON AT END OF FLOOR */}
          {onAddRoom && (
            <Pressable
              style={floorCardStyles.addRoomBtn}
              onPress={() => onAddRoom(floor.id)}
            >
              <View style={floorCardStyles.addRoomIconCircle}>
                <Text style={floorCardStyles.addRoomIconText}>+</Text>
              </View>
              <Text style={floorCardStyles.addRoomLabel}>{t('add_room')}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const floorCardStyles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roomsCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  scrollIndicator: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  scrollHintText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7C3AED',
  },
  floorStatsBar: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 8,
  },
  floorStatsText: {
    fontSize: 10,
    color: '#64748B',
  },
  boldText: {
    fontWeight: '700',
    color: '#1E293B',
  },
  greenText: {
    fontWeight: '700',
    color: '#16A34A',
  },
  purpleText: {
    fontWeight: '700',
    color: '#7C3AED',
  },
  roomsScroll: {
    flex: 1,
  },
  roomsScrollContent: {
    paddingBottom: 4,
  },
  roomsGrid: {
    gap: 8,
  },
  addRoomBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#C4B5FD',
    backgroundColor: '#FAF5FF',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  addRoomIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addRoomIconText: {
    color: '#7C3AED',
    fontSize: 16,
    fontWeight: '700',
    marginTop: -1,
  },
  addRoomLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
  },
  layersIconWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerSlice: {
    position: 'absolute',
    width: 14,
    height: 4,
    borderRadius: 1,
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    transform: [{ scaleX: 1.1 }],
  },
});

export default FloorCard;
