import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './SelectRoomBedScreen.styles';
import { BedItem, RoomItem } from './roomBedUtils';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedStatusText,
  localizeBedText,
  localizeRoomText,
} from '../../../../../utils/translations/domainLabels';

export interface SelectRoomBedRoomCardProps {
  room: RoomItem;
  selectedRoom: string;
  selectedBed: string;
  onSelectBed: (roomId: string, bedId: string) => void;
}

export function SelectRoomBedRoomCard({
  room,
  selectedRoom,
  selectedBed,
  onSelectBed,
}: SelectRoomBedRoomCardProps) {
  const { t } = useLanguage();
  const isRoomActive = selectedRoom === room.id;

  return (
    <View style={[s.roomCard, isRoomActive && s.roomCardActive]}>
      <View style={s.roomCardHeader}>
        <Text style={s.roomTitle}>{localizeRoomText(room.title, t)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons
            name={room.isAc ? 'snow' : 'sunny-outline'}
            size={14}
            color={room.isAc ? '#7C3AED' : '#64748B'}
          />
          <Text
            style={{
              fontSize: 11,
              fontWeight: '700',
              color: room.isAc ? '#7C3AED' : '#64748B',
            }}
          >
            {room.isAc ? t('ac_enabled_label') : t('non_ac_label')}
          </Text>
        </View>
      </View>

      <View style={s.bedsWrap}>
        {room.beds.map((bed: BedItem) => {
          const isBedActive = selectedRoom === room.id && selectedBed === bed.id;
          return (
            <TouchableOpacity
              key={bed.id}
              disabled={bed.occupied}
              style={[
                s.bedBox,
                bed.isMyBed &&
                !isBedActive && { backgroundColor: '#F0FDF4', borderColor: '#86EFAC' },
                bed.occupied && [
                  s.bedBoxOccupied,
                  { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
                ],
                isBedActive && s.bedBoxActive,
              ]}
              onPress={() => onSelectBed(room.id, bed.id)}
            >
              <Ionicons
                name={bed.occupied ? 'lock-closed' : bed.isMyBed ? 'checkmark-circle' : 'bed'}
                size={20}
                color={
                  bed.occupied
                    ? '#DC2626'
                    : bed.isMyBed
                      ? '#15803D'
                      : isBedActive
                        ? '#059669'
                        : '#6B7280'
                }
              />
              <Text
                style={[
                  s.bedTitle,
                  bed.isMyBed && !isBedActive && { color: '#15803D', fontWeight: '700' },
                  bed.occupied && { color: '#991B1B', textDecorationLine: 'line-through' },
                ]}
              >
                {localizeBedText(bed.id, t)}
              </Text>
              <Text
                style={[
                  s.bedStatus,
                  bed.occupied
                    ? { color: '#DC2626', fontWeight: '800' }
                    : bed.isMyBed
                      ? { color: '#15803D', fontWeight: '700' }
                      : { color: '#059669' },
                ]}
              >
                {localizeBedStatusText(bed.status, t)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
