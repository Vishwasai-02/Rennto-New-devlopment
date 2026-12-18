import React from 'react';
import { View, Text, Pressable, StyleSheet, DimensionValue } from 'react-native';
import { useLanguage } from '../../../../../utils/LanguageContext';

export interface RoomData {
  id: string;
  number: string;
  beds: number;
  occupied: number;
}

interface RoomCardProps {
  room: RoomData;
  floorId: string;
  onAddBed: (floorId: string, roomId: string) => void;
  onRemoveBed: (floorId: string, roomId: string) => void;
  onToggleBed: (floorId: string, roomId: string, bedIndex: number) => void;
  width?: DimensionValue;
}

/* Micro Vector Bed Icon */
const BedIcon = ({ active }: { active: boolean }) => (
  <View style={cardStyles.bedIconWrap}>
    <View style={[cardStyles.bedHeadboard, active && cardStyles.bedHeadboardActive]} />
    <View style={[cardStyles.bedMattress, active && cardStyles.bedMattressActive]} />
    <View style={[cardStyles.bedLeg, active && cardStyles.bedLegActive]} />
  </View>
);

export const RoomCard: React.FC<RoomCardProps> = ({
  room,
  floorId,
  onAddBed,
  onRemoveBed,
  onToggleBed,
  width = '100%',
}) => {
  const { t } = useLanguage();
  const isFull = room.occupied >= room.beds;
  const isPartial = room.occupied > 0 && room.occupied < room.beds;
  const isVacant = room.occupied === 0;

  return (
    <View style={[cardStyles.roomCard, { width }]}>
      {/* ROOM HEADER ROW */}
      <View style={cardStyles.headerRow}>
        <View style={cardStyles.roomIdentWrap}>
          <Text style={cardStyles.roomNumberText}>{t('room')} {room.number}</Text>
          <View
            style={[
              cardStyles.statusPill,
              isFull && cardStyles.statusPillFull,
              isPartial && cardStyles.statusPillPartial,
              isVacant && cardStyles.statusPillVacant,
            ]}
          >
            <Text
              style={[
                cardStyles.statusPillText,
                isFull && cardStyles.statusPillTextFull,
                isPartial && cardStyles.statusPillTextPartial,
                isVacant && cardStyles.statusPillTextVacant,
              ]}
            >
              {isFull ? t('full') : isPartial ? t('partial') : t('vacant')}
            </Text>
          </View>
        </View>

        <View style={cardStyles.rightControlWrap}>
          <Text style={cardStyles.bedsCountText}>
            {room.occupied}/{room.beds} {t('beds_word')}
          </Text>

          <View style={cardStyles.counterWrap}>
            {room.beds > 1 && (
              <Pressable
                style={cardStyles.minusBtn}
                onPress={() => onRemoveBed(floorId, room.id)}
                hitSlop={6}
              >
                <Text style={cardStyles.minusBtnText}>−</Text>
              </Pressable>
            )}
            <Pressable
              style={cardStyles.plusBtn}
              onPress={() => onAddBed(floorId, room.id)}
              hitSlop={6}
            >
              <Text style={cardStyles.plusBtnText}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* VISUAL BED SLOTS */}
      <View style={cardStyles.bedSlotsRow}>
        {Array.from({ length: room.beds }, (_, i) => {
          const isBedOccupied = i < room.occupied;
          return (
            <Pressable
              key={`bed-${i}`}
              style={[
                cardStyles.bedChip,
                isBedOccupied ? cardStyles.bedChipOccupied : cardStyles.bedChipVacant,
              ]}
              onPress={() => onToggleBed(floorId, room.id, i)}
              hitSlop={4}
            >
              <BedIcon active={isBedOccupied} />
              <Text
                style={[
                  cardStyles.bedChipText,
                  isBedOccupied ? cardStyles.bedChipTextOccupied : cardStyles.bedChipTextVacant,
                ]}
              >
                {t('bed_short')}{i + 1}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const cardStyles = StyleSheet.create({
  roomCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  roomIdentWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roomNumberText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#3730A3',
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillVacant: {
    backgroundColor: '#FEE2E2',
  },
  statusPillPartial: {
    backgroundColor: '#DCFCE7',
  },
  statusPillFull: {
    backgroundColor: '#EDE9FE',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusPillTextVacant: {
    color: '#DC2626',
  },
  statusPillTextPartial: {
    color: '#16A34A',
  },
  statusPillTextFull: {
    color: '#7C3AED',
  },
  rightControlWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bedsCountText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  counterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  plusBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusBtnText: {
    color: '#7C3AED',
    fontSize: 15,
    fontWeight: '700',
    marginTop: -1,
  },
  minusBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  minusBtnText: {
    color: '#64748B',
    fontSize: 15,
    fontWeight: '700',
    marginTop: -1,
  },
  bedSlotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  bedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  bedChipVacant: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  bedChipOccupied: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  bedChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  bedChipTextVacant: {
    color: '#64748B',
  },
  bedChipTextOccupied: {
    color: '#15803D',
  },
  bedIconWrap: {
    width: 10,
    height: 10,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bedHeadboard: {
    width: 2,
    height: 7,
    backgroundColor: '#94A3B8',
    position: 'absolute',
    left: 0,
    bottom: 0,
    borderRadius: 0.5,
  },
  bedHeadboardActive: {
    backgroundColor: '#15803D',
  },
  bedMattress: {
    width: 8,
    height: 4,
    backgroundColor: '#94A3B8',
    borderRadius: 1,
    marginBottom: 1,
  },
  bedMattressActive: {
    backgroundColor: '#15803D',
  },
  bedLeg: {
    width: 1,
    height: 2,
    backgroundColor: '#94A3B8',
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  bedLegActive: {
    backgroundColor: '#15803D',
  },
});

export default RoomCard;
