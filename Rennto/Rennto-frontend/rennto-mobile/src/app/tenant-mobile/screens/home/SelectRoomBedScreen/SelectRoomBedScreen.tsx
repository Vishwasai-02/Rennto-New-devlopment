import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StatusBar, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { styles as s } from './SelectRoomBedScreen.styles';
import {
  RoomItem,
  extractAvailableFloors,
  findActiveFloorObject,
  buildRoomsForFloor,
  computeSelectedRoomPrice,
} from './roomBedUtils';
import { SelectRoomBedRoomCard } from './SelectRoomBedRoomCard';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
} from '../../../../../utils/translations/domainLabels';

export interface SelectRoomBedScreenProps {
  navigation?: any;
  route?: any;
  onBack?: () => void;
}

export function SelectRoomBedScreen({
  navigation,
  route,
  onBack,
}: SelectRoomBedScreenProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);
  const property = route?.params?.property;
  const isAc = route?.params?.isAcSelected ?? false;

  const availableFloors = extractAvailableFloors(property);

  const [selectedFloor, setSelectedFloor] = useState(availableFloors[0] || 1);
  const [selectedRoom, setSelectedRoom] = useState('Room 101');
  const [selectedBed, setSelectedBed] = useState('Bed A (Window)');
  const [currentUserPhone, setCurrentUserPhone] = useState<string>('');

  React.useEffect(() => {
    let isMounted = true;
    async function loadPhone() {
      try {
        const cached = await AsyncStorage.getItem('@tenant_profile_data');
        if (cached && isMounted) {
          const p = JSON.parse(cached);
          const ph = p.mobileNumber || p.phone;
          if (ph) setCurrentUserPhone(String(ph).replace(/[^0-9]/g, '').slice(-10));
        }
        const cachedPhone = await AsyncStorage.getItem('tenantPhone');
        if (cachedPhone && isMounted) {
          setCurrentUserPhone((prev) => prev || cachedPhone.replace(/[^0-9]/g, '').slice(-10));
        }
        const rawUser = (await AsyncStorage.getItem('@tenant_user')) || (await AsyncStorage.getItem('@user'));
        if (rawUser && isMounted) {
          const u = JSON.parse(rawUser);
          const uPhone = (u.mobile || u.mobile_number || u.phone || '').replace(/[^0-9]/g, '').slice(-10);
          if (uPhone) setCurrentUserPhone((prev) => prev || uPhone);
        }
      } catch { }
    }
    loadPhone();
    return () => {
      isMounted = false;
    };
  }, []);

  const title = property?.title || t('executive_pg_hostel_fallback');

  const handleBack = () => {
    if (onBack) return onBack();
    if (navigation?.goBack) return navigation.goBack();
    if (navigation?.navigate) navigation.navigate('HostelDetails');
  };

  const activeFloorObj = findActiveFloorObject(property, selectedFloor);
  const rooms = buildRoomsForFloor({
    activeFloorObj,
    selectedFloor,
    isAc,
    currentUserPhone,
  });

  const handleConfirmBed = () => {
    const selectedRoomObj = rooms.find((r) => r.id === selectedRoom);
    const selectedBedObj = selectedRoomObj?.beds.find((b) => b.id === selectedBed);

    if (selectedBedObj?.occupied) {
      Alert.alert(
        t('bed_occupied_title'),
        t('selected_bed_already_occupied_msg')
      );
      return;
    }

    Alert.alert(
      t('bed_reserved_title'),
      t('bed_reserved_confirm_msg', {
        floor: localizeFloorText(selectedFloor, t),
        room: localizeRoomText(selectedRoom, t),
        bed: localizeBedText(selectedBed, t),
      }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('confirm_advance_book_btn'),
          onPress: () => {
            Alert.alert(
              t('reservation_locked_title'),
              t('bed_reservation_submitted_msg')
            );
            handleBack();
          },
        },
      ]
    );
  };

  const price = computeSelectedRoomPrice({
    property,
    rooms,
    selectedRoom,
    isAc,
  });

  // Auto-select the first available bed
  React.useEffect(() => {
    if (rooms && rooms.length > 0) {
      const currentRoomObj = rooms.find((r) => r.id === selectedRoom);
      const isCurrentBedVacant = currentRoomObj?.beds.some((b) => b.id === selectedBed && !b.occupied);
      if (!isCurrentBedVacant) {
        // Find first room with a vacant bed
        const roomWithVacant = rooms.find((r) => r.beds.some((b) => !b.occupied)) || rooms[0];
        if (roomWithVacant) {
          setSelectedRoom(roomWithVacant.id);
          const firstVacantBed = roomWithVacant.beds.find((b) => !b.occupied) || roomWithVacant.beds[0];
          if (firstVacantBed) {
            setSelectedBed(firstVacantBed.id);
          }
        }
      }
    }
  }, [selectedFloor, activeFloorObj]);

  const activeBedItem = rooms.find((r) => r.id === selectedRoom)?.beds.find((b) => b.id === selectedBed);
  const isSelectedBedOccupied = Boolean(activeBedItem?.occupied);

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in white screen theme (#FFFFFF) */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#FFFFFF',
            zIndex: 1000,
            borderBottomWidth: 1,
            borderBottomColor: '#E5E7EB',
          }}
        />
      )}

      {/* Header */}
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={s.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={20} color="#111827" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t('select_room_and_bed_title')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 10 && !isScrolled) {
            setIsScrolled(true);
          } else if (y <= 10 && isScrolled) {
            setIsScrolled(false);
          }
        }}
      >
        {/* Floor Selection */}
        <View style={s.card}>
          <Text style={s.cardTitle}>{t('select_floor_step')}</Text>
          <Text style={s.cardSubtitle}>{title}</Text>
          <View style={s.floorRow}>
            {availableFloors.map((fl) => {
              const active = selectedFloor === fl;
              return (
                <TouchableOpacity
                  key={fl}
                  style={[s.floorBtn, active && s.floorBtnActive]}
                  onPress={() => setSelectedFloor(fl)}
                >
                  <Text style={[s.floorBtnText, active && s.floorBtnTextActive]}>
                    {localizeFloorText(fl, t)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Room & Bed Grid */}
        <View style={s.card}>
          <Text style={s.cardTitle}>{t('step2_choose_available_bed')}</Text>
          <Text style={s.cardSubtitle}>
            {t('green_vacant_beds_hint')}
          </Text>

          {rooms.map((room: RoomItem) => (
            <SelectRoomBedRoomCard
              key={room.id}
              room={room}
              selectedRoom={selectedRoom}
              selectedBed={selectedBed}
              onSelectBed={(roomId, bedId) => {
                setSelectedRoom(roomId);
                setSelectedBed(bedId);
              }}
            />
          ))}
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={[s.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={s.bottomPriceCol}>
          <Text style={s.bottomLabel}>
            {localizeRoomText(selectedRoom, t)} • {localizeBedText(selectedBed, t)}
          </Text>
          <Text style={s.bottomPrice}>
            ₹{price.toLocaleString('en-IN')}{' '}
            <Text style={{ fontSize: 12, color: '#6B7280', fontWeight: '600' }}>
              {t('per_month')}
            </Text>
          </Text>
        </View>

        <TouchableOpacity
          style={[
            s.confirmBtn,
            isSelectedBedOccupied && { backgroundColor: '#9CA3AF', opacity: 0.65 },
          ]}
          activeOpacity={0.85}
          disabled={isSelectedBedOccupied}
          onPress={handleConfirmBed}
        >
          <Text style={s.confirmBtnText}>
            {isSelectedBedOccupied ? t('bed_occupied_title') : t('confirm_bed_btn')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default SelectRoomBedScreen;
