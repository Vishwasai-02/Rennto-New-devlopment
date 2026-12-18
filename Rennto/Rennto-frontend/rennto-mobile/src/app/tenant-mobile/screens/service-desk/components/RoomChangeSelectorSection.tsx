import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './NewStayRequestModal.styles';
import {
  ActiveStaySummary,
  BedSlotOption,
  EnrichedRoomOption,
} from './useRoomChangeOptions';
import { ParsedFloor } from '../../home/HostelDetailsScreen/components/existingTenantUtils';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedStatusText,
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

interface RoomChangeSelectorSectionProps {
  loading: boolean;
  loadError: string;
  activeStay: ActiveStaySummary | null;
  floorsList: ParsedFloor[];
  sharingOptions: string[];
  preferredSharing: string;
  selectedFloor: string;
  selectedRoomNo: string;
  selectedBed: string;
  roomsOnSelectedFloor: EnrichedRoomOption[];
  activeRoomOption: EnrichedRoomOption | null;
  onSelectSharing: (sharing: string) => void;
  onSelectFloor: (floorName: string) => void;
  onSelectRoom: (roomNo: string) => void;
  onSelectBed: (bedLabel: string) => void;
}

export const RoomChangeSelectorSection: React.FC<RoomChangeSelectorSectionProps> = ({
  loading,
  loadError,
  activeStay,
  floorsList,
  sharingOptions,
  preferredSharing,
  selectedFloor,
  selectedRoomNo,
  selectedBed,
  roomsOnSelectedFloor,
  activeRoomOption,
  onSelectSharing,
  onSelectFloor,
  onSelectRoom,
  onSelectBed,
}) => {
  const { t } = useLanguage();
  if (loading && floorsList.length === 0) {
    return (
      <View style={styles.stateBox}>
        <ActivityIndicator size="small" color="#7C3AED" />
        <Text style={styles.stateText}>{t('loading_hostel_floors_rooms_beds')}</Text>
      </View>
    );
  }

  if (!activeStay || floorsList.length === 0) {
    return (
      <View style={styles.stateBox}>
        <Ionicons name="bed-outline" size={24} color="#94A3B8" />
        <Text style={styles.stateText}>
          {loadError ||
            (!activeStay
              ? t('no_active_hostel_join_first')
              : t('no_floors_rooms_hostel_yet'))}
        </Text>
      </View>
    );
  }

  return (
    <>
      {/* Preferred Sharing */}
      <View style={styles.fieldBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.label}>{t('preferred_sharing_label')}</Text>
          {activeRoomOption && (
            <Text style={styles.selectedMetaHint}>
              {localizeSharingText(activeRoomOption.sharingLabel, t)} •{' '}
              {activeRoomOption.acLabel.toUpperCase() === 'AC' ? t('ac_label') : t('non_ac_label')}
              {activeRoomOption.rentValue > 0
                ? ` • ₹${activeRoomOption.rentValue.toLocaleString('en-IN')}${t('per_mo')}`
                : ''}
            </Text>
          )}
        </View>
        <View style={styles.pillsRow}>
          {sharingOptions.map((option) => {
            const active = preferredSharing === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => onSelectSharing(option)}
                activeOpacity={0.8}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {option === 'All' ? t('all_sharing') : localizeSharingText(option, t)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 1. Select Floor */}
      <View style={styles.fieldBlock}>
        <Text style={styles.label}>{t('step1_select_floor_req')}</Text>
        <View style={styles.pillsRow}>
          {floorsList.map((floor) => {
            const active = selectedFloor === floor.name;
            return (
              <TouchableOpacity
                key={floor.id}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => onSelectFloor(floor.name)}
                activeOpacity={0.8}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {localizeFloorText(floor.name, t)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 2. Select Room */}
      {selectedFloor !== '' && (
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>
            {t('step2_select_room_floor_req', { floor: localizeFloorText(selectedFloor, t) })}
          </Text>
          {roomsOnSelectedFloor.length === 0 ? (
            <View style={styles.inlineNoticeBox}>
              <Text style={styles.inlineNoticeText}>
                {t('no_sharing_rooms_on_floor', {
                  sharing: preferredSharing === 'All' ? '' : localizeSharingText(preferredSharing, t),
                  floor: localizeFloorText(selectedFloor, t),
                })}
              </Text>
              <TouchableOpacity onPress={() => onSelectSharing('All')} activeOpacity={0.7}>
                <Text style={styles.inlineLinkText}>{t('show_all_sharing')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.pillsRow}>
              {roomsOnSelectedFloor.map((opt) => {
                const active = selectedRoomNo === opt.room.roomNo;
                const isFull = opt.availableCount === 0;
                return (
                  <TouchableOpacity
                    key={opt.room.id}
                    style={[styles.roomCard, active && styles.roomCardActive]}
                    onPress={() => onSelectRoom(opt.room.roomNo)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.roomTitle, active && styles.roomTitleActive]}>
                      {localizeRoomText(opt.room.roomNo, t)}
                    </Text>
                    <Text style={[styles.roomSubtext, active && styles.roomSubtextActive]}>
                      {localizeSharingText(opt.sharingLabel, t)} •{' '}
                      {opt.acLabel.toUpperCase() === 'AC' ? t('ac_label') : t('non_ac_label')}
                    </Text>
                    <Text
                      style={[
                        styles.roomAvailText,
                        isFull ? styles.roomFullText : styles.roomOpenText,
                      ]}
                    >
                      {isFull
                        ? t('all_occupied_label')
                        : t('n_available_count', { count: String(opt.availableCount) })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* 3. Select Bed (Available or Occupied) */}
      {activeRoomOption && (
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>
            {t('step3_select_bed_room_sharing_req', {
              room: localizeRoomText(activeRoomOption.room.roomNo, t),
              sharing: localizeSharingText(activeRoomOption.sharingLabel, t),
            })}
          </Text>
          <View style={styles.pillsRow}>
            {activeRoomOption.beds.map((bed: BedSlotOption) => {
              const active = !bed.occupied && selectedBed === bed.label;
              return (
                <TouchableOpacity
                  key={bed.id}
                  disabled={bed.occupied}
                  onPress={() => onSelectBed(bed.label)}
                  activeOpacity={0.8}
                  style={[
                    styles.bedCard,
                    bed.occupied && styles.bedCardOccupied,
                    active && styles.bedCardActive,
                  ]}
                >
                  <View style={styles.bedHeaderRow}>
                    <Ionicons
                      name={bed.occupied ? 'lock-closed' : active ? 'checkmark-circle' : 'bed-outline'}
                      size={13}
                      color={bed.occupied ? '#DC2626' : active ? '#FFFFFF' : '#16A34A'}
                    />
                    <Text
                      style={[
                        styles.bedTitle,
                        bed.occupied && styles.bedTitleOccupied,
                        active && styles.bedTitleActive,
                      ]}
                    >
                      {localizeBedText(bed.label, t)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.bedStatusText,
                      bed.occupied ? styles.bedStatusOccupied : styles.bedStatusAvailable,
                      active && styles.bedStatusSelected,
                    ]}
                  >
                    {bed.isCurrentBed ? t('occupied_current_label') : localizeBedStatusText(bed.statusLabel, t)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </>
  );
};
