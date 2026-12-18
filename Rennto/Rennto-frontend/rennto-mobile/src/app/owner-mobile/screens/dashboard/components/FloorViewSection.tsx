import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { styles } from '../css/OwnerDashboard.styles';
import { FloorCard, FloorData } from './FloorCard';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText } from '../../../../../utils/translations/domainLabels';

interface FloorViewSectionProps {
  floors: FloorData[];
  activeFloorIndex: number;
  cardHeight: number;
  snapInterval: number;
  floorScrollRef: React.RefObject<any>;
  railScrollRef: React.RefObject<any>;
  onScrollToFloor: (index: number) => void;
  onFloorScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onAddBed: (floorId: string, roomId: string) => void;
  onRemoveBed: (floorId: string, roomId: string) => void;
  onToggleBed: (floorId: string, roomId: string, bedIndex: number) => void;
  onAddRoom: (floorId: string) => void;
}

export const FloorViewSection: React.FC<FloorViewSectionProps> = ({
  floors,
  activeFloorIndex,
  cardHeight,
  snapInterval,
  floorScrollRef,
  railScrollRef,
  onScrollToFloor,
  onFloorScroll,
  onAddBed,
  onRemoveBed,
  onToggleBed,
  onAddRoom,
}) => {
  const { t } = useLanguage();
  return (
    <View style={[styles.floorViewRow, { height: cardHeight }]}>
      {/* VERTICAL FLOOR RAIL (F1..F20) */}
      <View style={[styles.floorRail, { height: cardHeight }]}>
        <ScrollView
          ref={railScrollRef}
          style={styles.floorRailScroll}
          contentContainerStyle={styles.floorRailScrollContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
        >
          {floors.map((fl, idx) => {
            const isActive = idx === activeFloorIndex;
            return (
              <Pressable
                key={fl.id}
                onPress={() => onScrollToFloor(idx)}
                style={[
                  styles.floorBadge,
                  isActive ? styles.floorBadgeActive : styles.floorBadgeInactive,
                ]}
              >
                <Text
                  style={[
                    styles.floorBadgeText,
                    isActive
                      ? styles.floorBadgeTextActive
                      : styles.floorBadgeTextInactive,
                  ]}
                >
                  {localizeFloorText(fl.label, t)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* VERTICAL FLOOR CARDS SCROLL (F1 -> F2 -> F3 ... F20) */}
      <View style={[styles.floorCardsContainer, { height: cardHeight }]}>
        <ScrollView
          ref={floorScrollRef}
          style={styles.floorCardsScroll}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
          pagingEnabled={true}
          snapToInterval={snapInterval}
          decelerationRate="fast"
          onMomentumScrollEnd={onFloorScroll}
        >
          {floors.map((floor) => (
            <FloorCard
              key={floor.id}
              floor={floor}
              totalFloors={floors.length}
              cardHeight={cardHeight}
              onAddBed={onAddBed}
              onRemoveBed={onRemoveBed}
              onToggleBed={onToggleBed}
              onAddRoom={onAddRoom}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );
};
