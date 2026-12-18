import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../HostelBookNowModals.styles';
import {
  ParsedFloor,
  ParsedRoom,
  findBedOccupant,
  isOccupantMatchingTenant,
} from './existingTenantUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
  localizeSharingText,
} from '../../../../../../utils/translations/domainLabels';

export interface ExistingTenantFloorBedSectionProps {
  floorsList: ParsedFloor[];
  loadingBackendData: boolean;
  selectedFloor: string;
  selectedRoom: string;
  selectedBed: string;
  activeFloor?: ParsedFloor;
  activeRoom?: ParsedRoom;
  currentUserPhone: string;
  currentUserName: string;
  onSelectFloor: (floorName: string) => void;
  onSelectRoom: (roomNo: string) => void;
  onSelectBed: (bed: string) => void;
}

export function ExistingTenantFloorBedSection({
  floorsList,
  loadingBackendData,
  selectedFloor,
  selectedRoom,
  selectedBed,
  activeFloor,
  activeRoom,
  currentUserPhone,
  currentUserName,
  onSelectFloor,
  onSelectRoom,
  onSelectBed,
}: ExistingTenantFloorBedSectionProps) {
  const { t } = useLanguage();
  return (
    <>
      {/* Empty State if No Floors Found for Property */}
      {floorsList.length === 0 && !loadingBackendData && (
        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
          <Ionicons name="alert-circle-outline" size={32} color="#94A3B8" />
          <Text style={{ color: '#64748B', fontSize: 13, marginTop: 8, textAlign: 'center' }}>
            {t('no_floors_rooms_configured_owner')}
          </Text>
        </View>
      )}

      {/* 1. Floor Selection - Retrieved from Backend for this specific Property & Owner */}
      {floorsList.length > 0 && (
        <View style={s.fieldSection}>
          <Text style={s.fieldLabel}>{t('step1_select_floor_label')}</Text>
          <View style={s.chipsRow}>
            {floorsList.map((fl) => {
              const isActive = selectedFloor === fl.name;
              return (
                <TouchableOpacity
                  key={fl.id}
                  style={[s.chip, isActive && s.activeChip]}
                  onPress={() => onSelectFloor(fl.name)}
                >
                  <Text style={[s.chipText, isActive && s.activeChipText]}>
                    {localizeFloorText(fl.name, t)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* 2. Room Selection - Fixed Grid Layout Matching Bed Selection */}
      {selectedFloor !== '' && activeFloor && (
        <View style={s.fieldSection}>
          <Text style={s.fieldLabel}>{t('step2_select_room_label')}</Text>
          <View style={s.selectionGrid}>
            {activeFloor.rooms.map((rm) => {
              const isActive = selectedRoom === rm.roomNo;
              return (
                <View key={rm.id} style={s.selectionGridCell}>
                  <TouchableOpacity
                    style={[
                      s.selectionGridCard,
                      isActive && s.selectionGridCardActive,
                    ]}
                    onPress={() => onSelectRoom(rm.roomNo)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        s.selectionGridTitle,
                        isActive && s.selectionGridTitleActive,
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {localizeRoomText(rm.roomNo, t)}
                    </Text>
                    <Text
                      style={[
                        s.selectionGridSubtext,
                        isActive && s.selectionGridSubtextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {localizeSharingText(rm.sharing, t)}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* 3. Bed Selection - Fixed Grid Layout */}
      {selectedFloor !== '' && selectedRoom !== '' && activeRoom && (
        <View style={s.fieldSection}>
          <Text style={s.fieldLabel}>
            {t('step3_select_bed_sharing', { sharing: localizeSharingText(activeRoom.sharing, t) })}
          </Text>
          <View style={s.selectionGrid}>
            {activeRoom.beds.map((bed, bedIdx) => {
              const bedDigits = bed.replace(/\D/g, '');
              const selectedBedDigits = selectedBed.replace(/\D/g, '');
              const isActive =
                selectedBed === bed ||
                Boolean(bedDigits && selectedBedDigits && bedDigits === selectedBedDigits);
              const occupant = findBedOccupant(bed, bedIdx, activeRoom.tenants);
              const isMyBed = isOccupantMatchingTenant(occupant, currentUserPhone, currentUserName);
              const isOccupiedByOther = occupant !== null && !isMyBed;

              return (
                <View key={bed} style={s.selectionGridCell}>
                  <TouchableOpacity
                    disabled={isOccupiedByOther}
                    activeOpacity={0.8}
                    style={[
                      s.selectionGridCard,
                      isActive && s.selectionGridCardActive,
                      isMyBed && !isActive && {
                        backgroundColor: '#F0FDF4',
                        borderColor: '#86EFAC',
                      },
                      isOccupiedByOther && {
                        backgroundColor: '#FEE2E2',
                        borderColor: '#FCA5A5',
                        opacity: 0.65,
                      },
                    ]}
                    onPress={() => onSelectBed(bed)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      {isOccupiedByOther && (
                        <Ionicons name="lock-closed" size={12} color="#DC2626" />
                      )}
                      {isMyBed && (
                        <Ionicons
                          name="checkmark-circle"
                          size={13}
                          color={isActive ? '#FFFFFF' : '#15803D'}
                        />
                      )}
                      <Text
                        style={[
                          s.selectionGridTitle,
                          isActive && s.selectionGridTitleActive,
                          isMyBed && !isActive && { color: '#15803D' },
                          isOccupiedByOther && { color: '#DC2626', textDecorationLine: 'line-through' },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                      >
                        {localizeBedText(bed, t)}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[
                        s.selectionGridSubtext,
                        {
                          color: isOccupiedByOther
                            ? '#DC2626'
                            : isActive
                              ? '#EDE9FE'
                              : isMyBed
                                ? '#15803D'
                                : '#059669',
                        },
                      ]}
                    >
                      {isOccupiedByOther
                        ? `${t('occupied')}${occupant?.name ? ` (${occupant.name})` : ''}`
                        : isMyBed
                          ? t('your_bed_allocated_badge')
                          : t('available')}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </>
  );
}
