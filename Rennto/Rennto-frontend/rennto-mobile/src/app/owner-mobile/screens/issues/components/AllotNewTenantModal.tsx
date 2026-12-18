import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeFloorText,
  localizeRoomText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';
import { TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import { Floor, Room } from '../../dashboard/domain/building.types';
import styles from './AllotNewTenantModal.styles';

interface AllotNewTenantModalProps {
  visible: boolean;
  request: TenantRequestItem | null;
  floors: Floor[];
  onClose: () => void;
  onConfirmAllotment: (
    request: TenantRequestItem,
    floor: string,
    roomNumber: string,
    bedNumber: string,
    roomAcType?: 'AC' | 'Non-AC',
    sharing?: string,
    monthlyRent?: number
  ) => void;
}

export const AllotNewTenantModal: React.FC<AllotNewTenantModalProps> = ({
  visible,
  request,
  floors,
  onClose,
  onConfirmAllotment,
}) => {
  const { t } = useLanguage();
  const [wasVisible, setWasVisible] = useState(false);
  const [selectedFloorIndex, setSelectedFloorIndex] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedBedNumber, setSelectedBedNumber] = useState<number | null>(null);
  const [mismatchInfo, setMismatchInfo] = useState<{
    requestedAc: string;
    requestedSharing: string;
    selectedAc: string;
    selectedSharing: string;
    acMismatch: boolean;
    sharingMismatch: boolean;
    pendingArgs: [TenantRequestItem, string, string, string, 'AC' | 'Non-AC', string, number | undefined];
  } | null>(null);

  if (visible && !wasVisible && floors.length > 0) {
    setWasVisible(true);
    const findFirstVacantBed = (room: Room): number | null => {
      const total = room.beds || 1;
      for (let b = 1; b <= total; b += 1) {
        if (!room.tenants?.some((t) => Number(t.bed) === b)) return b;
      }
      return null;
    };

    const reqIsAc = request?.roomAcType === 'AC';
    const reqSharing = String(request?.sharing || '').toLowerCase();

    let bestFloorIdx = 0;
    let bestRoomId: string | null = floors[0]?.rooms[0]?.id || null;
    let bestBedNo: number | null = 1;
    let bestScore = -1;

    floors.forEach((fl, fIdx) => {
      (fl.rooms || []).forEach((rm) => {
        const vacantBed = findFirstVacantBed(rm);
        const rmIsAc = Boolean(rm.isAc || rm.acType === 'AC');
        const rmSharing = String(rm.sharing || `${rm.beds} Sharing`).toLowerCase();
        const score =
          (vacantBed !== null ? 4 : 0) +
          (rmIsAc === reqIsAc ? 2 : 0) +
          (reqSharing && rmSharing === reqSharing ? 1 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestFloorIdx = fIdx;
          bestRoomId = rm.id;
          bestBedNo = vacantBed ?? 1;
        }
      });
    });

    setSelectedFloorIndex(bestFloorIdx);
    setSelectedRoomId(bestRoomId);
    setSelectedBedNumber(bestBedNo);
    setMismatchInfo(null);
  } else if (!visible && wasVisible) {
    setWasVisible(false);
    setMismatchInfo(null);
  }

  if (!request) return null;

  const currentFloor = floors[selectedFloorIndex] || floors[0];
  const currentRoom = currentFloor?.rooms?.find((r) => r.id === selectedRoomId) || currentFloor?.rooms[0];

  // Helper to check if a bed is occupied
  const getOccupantForBed = (room: Room, bedNo: number) => {
    return room.tenants?.find((t) => Number(t.bed) === bedNo);
  };

  const handleConfirm = () => {
    if (!currentFloor || !currentRoom || !selectedBedNumber) {
      Alert.alert(t('incomplete_selection'), t('select_floor_room_bed_msg'));
      return;
    }

    const occupant = getOccupantForBed(currentRoom, selectedBedNumber);
    if (occupant) {
      Alert.alert(
        t('bed_occupied_title'),
        t('bed_occupied_by_select_other_msg', {
          bed: String(selectedBedNumber),
          name: occupant.name,
        })
      );
      return;
    }

    const floorLabel = currentFloor.label || `Floor ${currentFloor.floorNo}`;
    const roomNo = String(currentRoom.roomNo || currentRoom.label || '101');
    const bedNo = String(selectedBedNumber);
    const isAcRoom = Boolean(currentRoom.isAc || currentRoom.acType === 'AC');
    const selectedAc: 'AC' | 'Non-AC' = isAcRoom ? 'AC' : 'Non-AC';
    const roomSharing = currentRoom.sharing || `${currentRoom.beds || 1} Sharing`;
    const parsedRent = parseFloat(String(currentRoom.rent ?? currentRoom.price ?? '0'));
    const roomRent = !Number.isNaN(parsedRent) && parsedRent > 0 ? parsedRent : undefined;

    const reqAc = request.roomAcType?.toUpperCase() === 'AC' ? 'AC' : 'Non-AC';
    const reqSharingRaw = String(request.sharing || '').trim();
    const extractSharingCount = (val: string) => {
      const m = val.match(/\d+/);
      return m ? m[0] : val.toLowerCase();
    };
    const acMismatch = Boolean(request.roomAcType) && reqAc !== selectedAc;
    const sharingMismatch =
      Boolean(reqSharingRaw) &&
      extractSharingCount(reqSharingRaw) !== extractSharingCount(roomSharing);

    if (acMismatch || sharingMismatch) {
      setMismatchInfo({
        requestedAc: reqAc,
        requestedSharing: reqSharingRaw || '1 Sharing',
        selectedAc,
        selectedSharing: roomSharing,
        acMismatch,
        sharingMismatch,
        pendingArgs: [request, floorLabel, roomNo, bedNo, selectedAc, roomSharing, roomRent],
      });
      return;
    }

    onConfirmAllotment(request, floorLabel, roomNo, bedNo, selectedAc, roomSharing, roomRent);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* 1. HEADER */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="bed" size={20} color="#7C3AED" />
                <Text style={styles.title}>{t('allot_room_bed_title')}</Text>
              </View>
              <Text style={styles.subtitle}>
                {t('assign_room_matching_prefs')}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* 2. TENANT REQUIREMENTS SUMMARY */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(request.tenantName || 'T').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tenantName}>{request.tenantName}</Text>
                  <Text style={styles.tenantPhone}>{request.phone || t('no_phone')}</Text>
                </View>
                {request.paymentStatus && (
                  <View
                    style={[
                      styles.paymentPill,
                      {
                        backgroundColor:
                          request.paymentStatus === 'Fully Paid'
                            ? '#DCFCE7'
                            : request.paymentStatus === 'Advance Paid'
                            ? '#FEF3C7'
                            : '#F1F5F9',
                      },
                    ]}
                  >
                    <Ionicons
                      name="checkmark-circle"
                      size={12}
                      color={
                        request.paymentStatus === 'Fully Paid'
                          ? '#16A34A'
                          : request.paymentStatus === 'Advance Paid'
                          ? '#D97706'
                          : '#64748B'
                      }
                    />
                    <Text
                      style={[
                        styles.paymentPillText,
                        {
                          color:
                            request.paymentStatus === 'Fully Paid'
                              ? '#15803D'
                              : request.paymentStatus === 'Advance Paid'
                              ? '#B45309'
                              : '#475569',
                        },
                      ]}
                    >
                      {request.paymentStatus === 'Fully Paid'
                        ? t('fully_paid_status')
                        : request.paymentStatus === 'Advance Paid'
                        ? t('advance_paid_status')
                        : t('pending_status_short')}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.requirementsGrid}>
                <View style={styles.reqItem}>
                  <Text style={styles.reqLabel}>{t('sharing_req_upper')}</Text>
                  <Text style={styles.reqValue}>
                    {localizeSharingText(request.sharing || '1 Sharing', t)}
                  </Text>
                </View>
                <View style={styles.reqItem}>
                  <Text style={styles.reqLabel}>{t('ac_type_upper')}</Text>
                  <Text style={styles.reqValue}>
                    {request.roomAcType?.toUpperCase() === 'AC' ? t('ac_label') : t('non_ac_label')}
                  </Text>
                </View>
                <View style={styles.reqItem}>
                  <Text style={styles.reqLabel}>{t('checkin_upper')}</Text>
                  <Text style={styles.reqValue}>{request.checkInDate || t('immediate_label')}</Text>
                </View>
                <View style={styles.reqItem}>
                  <Text style={styles.reqLabel}>{t('monthly_rent_upper')}</Text>
                  <Text style={[styles.reqValue, { color: '#16A34A' }]}>
                    {request.monthlyRent || `₹6,500${t('per_mo')}`}
                  </Text>
                </View>
              </View>
            </View>

            {/* 3. STEP 1: SELECT FLOOR */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>{t('select_floor_step')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.floorRow}>
                {floors.map((fl, idx) => {
                  const isSelected = selectedFloorIndex === idx;
                  return (
                    <TouchableOpacity
                      key={fl.id || `floor-${idx}`}
                      style={[styles.floorChip, isSelected && styles.floorChipActive]}
                      onPress={() => {
                        setSelectedFloorIndex(idx);
                        if (fl.rooms.length > 0) {
                          setSelectedRoomId(fl.rooms[0].id);
                          setSelectedBedNumber(1);
                        } else {
                          setSelectedRoomId(null);
                          setSelectedBedNumber(null);
                        }
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="layers-outline"
                        size={14}
                        color={isSelected ? '#FFFFFF' : '#64748B'}
                      />
                      <Text style={[styles.floorChipText, isSelected && styles.floorChipTextActive]}>
                        {localizeFloorText(fl.label || `Floor ${fl.floorNo}`, t)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 4. STEP 2: SELECT ROOM */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>{t('select_room_step')}</Text>
              {currentFloor && currentFloor.rooms.length > 0 ? (
                <View style={styles.roomsGrid}>
                  {currentFloor.rooms.map((rm) => {
                    const isSelected = selectedRoomId === rm.id;
                    const occupiedCount = rm.tenants?.length || 0;
                    const totalBeds = rm.beds || 1;
                    const isFull = occupiedCount >= totalBeds;
                    const isAcRoom = rm.isAc || rm.acType === 'AC';
                    const matchesAc =
                      request.roomAcType === 'AC' ? isAcRoom : !isAcRoom;

                    return (
                      <TouchableOpacity
                        key={rm.id}
                        style={[
                          styles.roomCard,
                          isSelected && styles.roomCardActive,
                          isFull && styles.roomCardFull,
                        ]}
                        onPress={() => {
                          setSelectedRoomId(rm.id);
                          setSelectedBedNumber(1);
                        }}
                        activeOpacity={0.8}
                      >
                        <View style={styles.roomCardTop}>
                          <Text style={[styles.roomCardNumber, isSelected && { color: '#7C3AED' }]}>
                            {localizeRoomText(rm.roomNo, t)}
                          </Text>
                          {matchesAc && (
                            <View style={styles.matchBadge}>
                              <Ionicons name="sparkles" size={10} color="#059669" />
                              <Text style={styles.matchBadgeText}>{t('match_label')}</Text>
                            </View>
                          )}
                        </View>

                        <Text style={styles.roomSharingLabel}>
                          {localizeSharingText(rm.sharing || `${rm.beds} Sharing`, t)} •{' '}
                          {isAcRoom ? t('ac_label') : t('non_ac_label')}
                        </Text>

                        <View style={styles.occupancyRow}>
                          <View
                            style={[
                              styles.occupancyDot,
                              { backgroundColor: isFull ? '#EF4444' : '#10B981' },
                            ]}
                          />
                          <Text style={styles.occupancyText}>
                            {t('occupied_ratio', {
                              occupied: String(occupiedCount),
                              total: String(totalBeds),
                            })}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <Text style={styles.emptyNote}>{t('no_rooms_on_floor')}</Text>
              )}
            </View>

            {/* 5. STEP 3: SELECT BED */}
            {currentRoom && (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>
                  {t('select_bed_in_room_step', { room: localizeRoomText(currentRoom.roomNo, t) })}
                </Text>
                <View style={styles.bedsGrid}>
                  {Array.from({ length: currentRoom.beds || 1 }, (_, i) => i + 1).map((bedNo) => {
                    const occupant = getOccupantForBed(currentRoom, bedNo);
                    const isOccupied = Boolean(occupant);
                    const isSelected = selectedBedNumber === bedNo;

                    return (
                      <TouchableOpacity
                        key={`bed-${bedNo}`}
                        disabled={isOccupied}
                        style={[
                          styles.bedCard,
                          isSelected && styles.bedCardActive,
                          isOccupied && styles.bedCardOccupied,
                        ]}
                        onPress={() => setSelectedBedNumber(bedNo)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="bed-outline"
                          size={18}
                          color={
                            isSelected ? '#FFFFFF' : isOccupied ? '#94A3B8' : '#16A34A'
                          }
                        />
                        <Text
                          style={[
                            styles.bedNumberText,
                            isSelected && { color: '#FFFFFF' },
                            isOccupied && { color: '#94A3B8' },
                          ]}
                        >
                          {`${t('bed')} ${bedNo}`}
                        </Text>
                        {isOccupied ? (
                          <Text style={styles.bedOccupantName} numberOfLines={1}>
                            {occupant?.name}
                          </Text>
                        ) : (
                          <Text style={[styles.bedVacantText, isSelected && { color: '#FFFFFF' }]}>
                            {t('vacant_label')}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          {/* 6. BOTTOM ACTION BAR */}
          <View style={styles.bottomBar}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn} activeOpacity={0.8}>
              <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirm}
              style={[
                styles.confirmBtn,
                (!currentRoom || !selectedBedNumber) && { opacity: 0.5 },
              ]}
              activeOpacity={0.85}
              disabled={!currentRoom || !selectedBedNumber}
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.confirmBtnText}>
                {t('confirm_allotment')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Room / Sharing Mismatch Confirmation Popup */}
      <Modal
        visible={Boolean(mismatchInfo)}
        transparent
        animationType="fade"
        onRequestClose={() => setMismatchInfo(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: '#FFFFFF',
              borderRadius: 18,
              padding: 20,
              shadowColor: '#000',
              shadowOpacity: 0.15,
              shadowRadius: 16,
              elevation: 8,
            }}
          >
            <View style={{ alignItems: 'center', marginBottom: 14 }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#FEF3C7',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <Ionicons name="warning" size={26} color="#D97706" />
              </View>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#0F172A', textAlign: 'center' }}>
                Different Room Selected
              </Text>
              <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 4 }}>
                This room does not match what the tenant asked for.
              </Text>
            </View>

            {mismatchInfo && (
              <View style={{ gap: 10, marginBottom: 18 }}>
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderColor: '#BBF7D0',
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#15803D', marginBottom: 2 }}>
                    TENANT ASKED FOR
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
                    {`${mismatchInfo.requestedAc} • ${localizeSharingText(mismatchInfo.requestedSharing, t)}`}
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: '#FEF2F2',
                    borderColor: '#FECACA',
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#B91C1C', marginBottom: 2 }}>
                    YOU ARE ALLOTTING
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
                    {`${mismatchInfo.selectedAc} • ${localizeSharingText(mismatchInfo.selectedSharing, t)}`}
                  </Text>
                </View>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setMismatchInfo(null)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                }}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#334155' }}>
                  Change Room
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  const args = mismatchInfo?.pendingArgs;
                  setMismatchInfo(null);
                  if (args) {
                    onConfirmAllotment(...args);
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: '#D97706',
                  alignItems: 'center',
                }}
                activeOpacity={0.85}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
                  Allot Anyway
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};
