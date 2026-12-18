import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Pressable,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../../../../utils/LanguageContext';
import { useBuilding } from '../../../../context/BuildingContext';
import { Floor, Room } from '../dashboard/domain/building.types';
import {
  FloorLayoutEditorModal,
  FloorItem,
  RoomItem,
} from '../../../../screens/auth/FloorLayoutEditorModal';
import {
  styles as registerStyles,
  colors as registerColors,
} from '../../../../screens/auth/RegisterScreen.styles';
import { useResponsive } from '../../../../utils/responsive';
import styles from './OwnerEditBuildingScreen.styles';

function toEditorFloors(buildingFloors: Floor[]): FloorItem[] {
  return buildingFloors.map((f, fIdx) => ({
    id: f.id || `floor-${fIdx + 1}`,
    name: f.label || `Floor ${f.floorNo ?? fIdx + 1}`,
    rooms: (f.rooms || []).map((r, rIdx) => {
      const bedsNum = Math.max(1, Number(r.beds) || 1);
      const isAc =
        r.isAc !== undefined
          ? Boolean(r.isAc)
          : String(r.acType || '').toLowerCase() === 'ac';
      const rentVal = Number(r.rent ?? r.price ?? 0) || undefined;
      return {
        id: r.id || `room-${fIdx + 1}-${rIdx + 1}`,
        number: r.label || String(r.roomNo || `${fIdx + 1}0${rIdx + 1}`),
        sharing: String(bedsNum),
        isAc,
        acType: isAc ? 'AC' : 'Non AC',
        rent: rentVal,
        price: rentVal,
      };
    }),
  }));
}

function toBuildingFloors(
  editorFloors: FloorItem[],
  previousFloors: Floor[],
): Floor[] {
  const prevRoomMap = new Map<string, Room>();
  const prevFloorMap = new Map<string, Floor>();
  previousFloors.forEach((pf) => {
    prevFloorMap.set(pf.id, pf);
    (pf.rooms || []).forEach((pr) => {
      prevRoomMap.set(pr.id, pr);
    });
  });

  return editorFloors.map((ef, fIdx) => {
    const existingFloor = prevFloorMap.get(ef.id);
    const parsedFloorNo = parseInt(ef.name.replace(/\D/g, ''), 10);
    const floorNo = Number.isFinite(parsedFloorNo)
      ? parsedFloorNo
      : existingFloor?.floorNo ?? fIdx + 1;

    const rooms: Room[] = (ef.rooms || []).map((er: RoomItem, rIdx) => {
      const existingRoom = prevRoomMap.get(er.id);
      const beds = Math.max(
        1,
        parseInt(String(er.sharing || '1').replace(/\D/g, ''), 10) || 1,
      );
      const isAc =
        er.acType !== undefined
          ? er.acType === 'AC'
          : Boolean(er.isAc ?? existingRoom?.isAc);
      const parsedRoomNo = parseInt(String(er.number || '').replace(/\D/g, ''), 10);
      const roomNo = Number.isFinite(parsedRoomNo)
        ? parsedRoomNo
        : existingRoom?.roomNo ?? `${floorNo}0${rIdx + 1}`;
      const rentVal = Number(er.rent ?? er.price ?? existingRoom?.rent ?? 0);

      return {
        ...existingRoom,
        id: er.id,
        roomNo,
        label: er.number || String(roomNo),
        beds,
        tenants: existingRoom?.tenants || [],
        isAc,
        acType: isAc ? 'AC' : 'Non AC',
        sharing: String(beds),
        rent: rentVal > 0 ? rentVal : existingRoom?.rent,
        price: rentVal > 0 ? rentVal : existingRoom?.price,
      };
    });

    return {
      id: ef.id,
      floorNo,
      label: ef.name || `Floor ${floorNo}`,
      rooms,
    };
  });
}

export function OwnerEditBuildingScreen() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { safeHorizontal, fontSize } = useResponsive();

  const {
    property,
    floors,
    setOwnerData,
    totalRooms,
    totalBeds,
  } = useBuilding();

  const [isLayoutEditorVisible, setIsLayoutEditorVisible] = useState(false);
  const floorsRef = useRef(floors);

  useEffect(() => {
    floorsRef.current = floors;
  }, [floors]);

  const editorFloors = useMemo(() => toEditorFloors(floors), [floors]);

  const handleSetEditorFloors: React.Dispatch<React.SetStateAction<FloorItem[]>> =
    useCallback(
      (updater) => {
        const prevBuildingFloors = floorsRef.current;
        const prevEditor = toEditorFloors(prevBuildingFloors);
        const nextEditor =
          typeof updater === 'function' ? updater(prevEditor) : updater;
        const nextBuilding = toBuildingFloors(nextEditor, prevBuildingFloors);
        floorsRef.current = nextBuilding;
        setOwnerData(property, nextBuilding);
      },
      [property, setOwnerData],
    );

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate('OwnerDashboard');
    }
  };

  const topPadding = insets.top + (Platform.OS === 'ios' ? 12 : 8);

  return (
    <View
      style={[
        styles.container,
        {
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <StatusBar barStyle="light-content" />

      {/* Top Purple Gradient Header */}
      <LinearGradient
        colors={['#5B21B6', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerGradient, { paddingTop: topPadding }]}
      >
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.backBtnPill}
            onPress={handleBack}
            activeOpacity={0.7}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={16} color="#FFFFFF" />
            <Text style={styles.backBtnText}>{t('back')}</Text>
          </TouchableOpacity>

          <View style={styles.floorsCountPill}>
            <MaterialCommunityIcons name="office-building" size={16} color="#FFFFFF" />
            <Text style={styles.floorsCountText}>
              {t('floors_count_label', { count: String(floors.length) })}
            </Text>
          </View>
        </View>

        <Text style={[styles.headerTitle, { fontSize: fontSize(22) }]}>
          {t('edit_building_structure')}
        </Text>
        <Text style={styles.headerSubtitle} numberOfLines={1}>
          {property.name} • {property.address}
        </Text>
      </LinearGradient>

      {/* Registration-style Floor, Rooms & Beds Overview + Layout Editor Launcher */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 18,
          paddingBottom: Math.max(insets.bottom + 24, 32),
          paddingHorizontal: Math.max(0, safeHorizontal - 16),
        }}
      >
        {/* Layout Configuration Overview Card (matches Registration Floor Step) */}
        <View style={registerStyles.layoutConfigCard}>
          <View style={registerStyles.layoutCenterIcon}>
            <MaterialCommunityIcons
              name="office-building"
              size={30}
              color={registerColors.purpleLight}
            />
          </View>
          <Text style={registerStyles.layoutFloorsTitle}>
            {t('floors_count_label', { count: String(floors.length) })}
          </Text>
          <Text style={registerStyles.layoutRoomsSubtitle}>
            {t('rooms_beds_total_summary', {
              rooms: String(totalRooms),
              beds: String(totalBeds),
            })}
          </Text>
          <Text style={registerStyles.layoutHeading}>
            {t('configure_building_layout')}
          </Text>
          <Text style={registerStyles.layoutDesc}>
            {t('configure_building_layout_desc')}
          </Text>
          <Pressable
            onPress={() => setIsLayoutEditorVisible(true)}
            style={registerStyles.openLayoutBtn}
          >
            <Text style={registerStyles.openLayoutBtnText}>
              {t('open_layout_editor')}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Summary Stats Row (matches Registration Floor Step) */}
        <View style={registerStyles.statsRow}>
          <View style={registerStyles.statCard}>
            <View style={registerStyles.statIconBox}>
              <Ionicons
                name="layers-outline"
                size={20}
                color={registerColors.purpleLight}
              />
            </View>
            <View>
              <Text style={registerStyles.statValue}>{floors.length}</Text>
              <Text style={registerStyles.statLabel}>{t('floors_label')}</Text>
            </View>
          </View>

          <View style={registerStyles.statCard}>
            <View style={registerStyles.statIconBox}>
              <MaterialCommunityIcons
                name="door-open"
                size={20}
                color={registerColors.purpleLight}
              />
            </View>
            <View>
              <Text style={registerStyles.statValue}>{totalRooms}</Text>
              <Text style={registerStyles.statLabel}>{t('rooms_label')}</Text>
            </View>
          </View>

          <View style={registerStyles.statCard}>
            <View style={registerStyles.statIconBox}>
              <FontAwesome5
                name="bed"
                size={16}
                color={registerColors.purpleLight}
              />
            </View>
            <View>
              <Text style={registerStyles.statValue}>{totalBeds}</Text>
              <Text style={registerStyles.statLabel}>{t('beds_label')}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Registration Floor, Rooms & Beds Layout Editor Modal */}
      <FloorLayoutEditorModal
        visible={isLayoutEditorVisible}
        onClose={() => setIsLayoutEditorVisible(false)}
        floors={editorFloors}
        setFloors={handleSetEditorFloors}
        basicRent={property?.basicRent ?? ''}
        acExtraCharge={property?.acExtraCharge ?? ''}
      />
    </View>
  );
}

export default OwnerEditBuildingScreen;
