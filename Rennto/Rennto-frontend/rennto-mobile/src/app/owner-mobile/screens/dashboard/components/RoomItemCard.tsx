import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Room } from '../domain/building.types';
import { ROOM_STATUS_CONFIG, BUILDING_COLORS } from '../domain/building.constants';
import { floorStyles } from '../css/BuildingFloor.styles';
import { useBuilding } from '../../../../../context/BuildingContext';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface RoomItemCardProps {
  room: Room;
  onPress: () => void;
  onAddPress: () => void;
}

export const RoomItemCard: React.FC<RoomItemCardProps> = ({
  room,
  onPress,
  onAddPress,
}) => {
  const { t } = useLanguage();
  const { property } = useBuilding();

  const tenantsList = Array.isArray(room.tenants) ? room.tenants : [];
  const count = tenantsList.length;
  const bedsCount = Number(room.beds) || 1;
  const isOccupied = count > 0;
  const isFull = count >= bedsCount;
  const hasBlockedTenant = tenantsList.some((t) => t.status === 'Blocked' || Boolean((t as any).isBlocked));

  // AC resolution: true if flagged or acType is AC
  const isAc = Boolean(
    room.isAc === true ||
    room.acType === 'AC' ||
    (room as any).ac === true ||
    String(room.acType || '').toUpperCase() === 'AC'
  );

  // Pricing resolution: base property rent + dynamic AC extra charge
  const propertyBaseRent = Number(property?.basicRent) || 0;
  const acExtra = Number(room.acExtraCharge || property?.acExtraCharge) || 0;
  const rawRoomRent = Number(room.rent ?? room.price);

  let finalPrice = propertyBaseRent;
  if (!isNaN(rawRoomRent) && rawRoomRent > 0) {
    finalPrice = rawRoomRent;
  } else if (isAc && acExtra > 0) {
    finalPrice = propertyBaseRent + acExtra;
  }

  // Object mapping for status badge
  const statusKey = !isOccupied ? 'vacant' : isFull ? 'occupied' : 'partial';
  const statusConfig = ROOM_STATUS_CONFIG[statusKey] || ROOM_STATUS_CONFIG['vacant'];

  return (
    <TouchableOpacity
      style={[
        floorStyles.premiumRoomCard,
        hasBlockedTenant && { borderColor: '#FCA5A5', borderWidth: 1.5 },
      ]}
      activeOpacity={0.8}
      onPress={onPress}
    >
      {/* 1. TOP ROW: ROOM NUMBER & OCCUPANCY STATUS BADGE */}
      <View style={floorStyles.roomCardHeader}>
        <Text style={floorStyles.roomNoText} numberOfLines={1}>
          {room.label || room.roomNo || t('room') || 'Room'}
        </Text>
        <View
          style={[
            floorStyles.statusBadge,
            { backgroundColor: hasBlockedTenant ? '#FEE2E2' : statusConfig.bg },
          ]}
        >
          <Text
            style={[
              floorStyles.statusBadgeText,
              { color: hasBlockedTenant ? '#DC2626' : statusConfig.textColor },
            ]}
          >
            {hasBlockedTenant ? (t('blocked') || 'Blocked') : (t(statusKey) || statusConfig.label)}
          </Text>
        </View>
      </View>

      {/* 2. AC / NON-AC BADGE */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, marginBottom: 3 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 2,
            paddingHorizontal: 7,
            borderRadius: 6,
            backgroundColor: isAc ? '#EDE9FE' : '#F1F5F9',
            borderWidth: 1,
            borderColor: isAc ? '#C4B5FD' : '#E2E8F0',
          }}
        >
          <MaterialCommunityIcons
            name={isAc ? 'air-conditioner' : 'fan'}
            size={12}
            color={isAc ? '#6C2BD9' : '#64748B'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={{
              fontSize: 10,
              fontWeight: '800',
              color: isAc ? '#6C2BD9' : '#475569',
              letterSpacing: 0.2,
            }}
          >
            {isAc ? (t('ac_room') || 'AC ROOM') : (t('non_ac') || 'NON-AC')}
          </Text>
        </View>
      </View>

      {/* 3. BEDS OCCUPANCY COUNT & BOTTOM ACTION BUTTON */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <Text style={floorStyles.bedsLabelText}>
          {count}/{bedsCount} {t('beds') || 'Beds'}
        </Text>

        {isFull ? (
          <View
            style={[
              floorStyles.cardAddBtn,
              { backgroundColor: 'rgba(34, 197, 94, 0.12)' },
            ]}
          >
            <Ionicons
              name="checkmark-circle"
              size={18}
              color={BUILDING_COLORS.success}
            />
          </View>
        ) : (
          <TouchableOpacity
            style={floorStyles.cardAddBtn}
            onPress={onAddPress}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={18} color={BUILDING_COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* 4. BLOCKED CANDIDATE PILL (IF PRESENT) */}
      {hasBlockedTenant && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <Ionicons name="ban" size={11} color="#DC2626" style={{ marginRight: 3 }} />
          <Text style={{ color: '#DC2626', fontSize: 10, fontWeight: '700' }}>
            {t('blocked_candidate') || 'Blocked candidate'}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default RoomItemCard;
