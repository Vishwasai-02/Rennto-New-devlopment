import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './NewStayRequestModal.styles';
import {
  CreateStayRequestInput,
  StayRequestPayload,
  StayRequestType,
} from '../../../../../services/api/stayRequestApi';
import { formatRoomLabel } from '../../home/HostelDetailsScreen/allottedRoomUtils';
import { RoomChangeSelectorSection } from './RoomChangeSelectorSection';
import { useRoomChangeOptions } from './useRoomChangeOptions';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeFloorText,
  localizeRoomText,
  localizeBedText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

export type { StayRequestPayload, StayRequestType };

interface NewStayRequestModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: CreateStayRequestInput) => Promise<void>;
  defaultType?: StayRequestType;
}

function getDefaultEffectiveDate(): string {
  const target = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function NewStayRequestModal({
  visible,
  onClose,
  onSubmit,
  defaultType = 'Room Change',
}: NewStayRequestModalProps) {
  const { t } = useLanguage();
  const { height: screenHeight } = useWindowDimensions();
  const scrollViewRef = useRef<any>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [requestType, setRequestType] = useState<StayRequestType>(defaultType);
  const [effectiveDate, setEffectiveDate] = useState(getDefaultEffectiveDate);
  const [effectiveTime, setEffectiveTime] = useState('11:00 AM');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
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
    selectedBedSlot,
    handleSelectSharingFilter,
    handleSelectFloor,
    handleSelectRoom,
    setSelectedBed,
    resetRoomSelection,
  } = useRoomChangeOptions(visible);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (e: any) => setKeyboardHeight(e?.endCoordinates?.height || 0);
    const onHide = () => setKeyboardHeight(0);
    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const currentStaySummary = activeStay
    ? [
      activeStay.propertyName,
      activeStay.floor ? localizeFloorText(activeStay.floor, t) : '',
      activeStay.roomNumber ? localizeRoomText(formatRoomLabel(activeStay.roomNumber), t) : '',
      activeStay.bedNumber ? localizeBedText(activeStay.bedNumber, t) : '',
      activeStay.sharing ? `(${localizeSharingText(activeStay.sharing, t)})` : '',
    ]
      .filter(Boolean)
      .join(' • ')
    : loading
      ? t('loading_current_room_details')
      : t('no_active_hostel_allotment');

  const handleSubmit = async () => {
    if (!activeStay) {
      Alert.alert(
        t('active_stay_required_title'),
        t('active_stay_required_msg')
      );
      return;
    }

    if (requestType === 'Room Change') {
      if (!selectedFloor) {
        Alert.alert(t('floor_required_title'), t('select_target_floor_msg'));
        return;
      }
      if (!selectedRoomNo || !activeRoomOption) {
        Alert.alert(t('room_required_title'), t('select_target_room_msg'));
        return;
      }
      if (!selectedBed || !selectedBedSlot || selectedBedSlot.occupied) {
        Alert.alert(t('available_bed_required_title'), t('select_available_bed_msg'));
        return;
      }
    }

    if (!reason.trim()) {
      Alert.alert(t('details_required_title'), t('provide_brief_reason_owner'));
      return;
    }

    const resolvedSharing =
      requestType === 'Room Change'
        ? activeRoomOption?.sharingLabel || (preferredSharing !== 'All' ? preferredSharing : '')
        : activeStay.sharing;

    setSubmitting(true);
    try {
      await onSubmit({
        propertyId: activeStay.propertyId || undefined,
        requestType,
        requestedFloor: requestType === 'Room Change' ? selectedFloor : undefined,
        requestedRoom: requestType === 'Room Change' ? selectedRoomNo : undefined,
        requestedBed: requestType === 'Room Change' ? selectedBed : undefined,
        preferredSharing: resolvedSharing || undefined,
        roomAcType:
          requestType === 'Room Change'
            ? activeRoomOption?.acLabel || activeStay.roomAcType
            : activeStay.roomAcType,
        requestedRent:
          requestType === 'Room Change' && activeRoomOption?.rentValue
            ? activeRoomOption.rentValue
            : undefined,
        effectiveDate: effectiveDate.trim(),
        effectiveTime: requestType === 'Vacate Notice' ? effectiveTime.trim() : undefined,
        vacatedTime: requestType === 'Vacate Notice' ? effectiveTime.trim() : undefined,
        reason: reason.trim(),
        currentFloor: activeStay.floor,
        currentRoom: activeStay.roomNumber,
        currentBed: activeStay.bedNumber,
        currentSharing: activeStay.sharing,
      });

      setReason('');
      resetRoomSelection();
      onClose();
      Alert.alert(
        t('request_sent_to_owner_title'),
        t('request_sent_to_owner_msg')
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.details?.[0]?.message ||
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t('unable_submit_request_retry');
      Alert.alert(t('request_error_title'), msg);
    } finally {
      setSubmitting(false);
    }
  };

  const maxModalHeight =
    keyboardHeight > 0
      ? Math.max(300, screenHeight - keyboardHeight - (Platform.OS === 'ios' ? 44 : 28))
      : '88%';

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.backdropTouchable} />
        </TouchableWithoutFeedback>

        <View
          style={[
            styles.modalCard,
            keyboardHeight > 0 && {
              marginBottom: keyboardHeight,
              maxHeight: maxModalHeight,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.modalTitle}>{t('new_request_for_owner')}</Text>
              <Text style={styles.modalSubtitle} numberOfLines={2}>
                {t('current_colon')} {currentStaySummary}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={{ paddingBottom: keyboardHeight > 0 ? 28 : 24 }}
          >
            {/* Request Type Selector (Room Change & Vacate Notice only) */}
            <Text style={styles.label}>{t('select_request_type')}</Text>
            <View style={styles.typeSelectorRow}>
              {(['Room Change', 'Vacate Notice'] as const).map((type) => {
                const active = requestType === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typeOption, active && styles.typeOptionActive]}
                    onPress={() => setRequestType(type)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.typeOptionText, active && styles.typeOptionTextActive]}>
                      {type === 'Room Change' ? t('room_change') : t('vacate_notice')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Room Change: Preferred Sharing + Select Floor + Select Room + Select Bed */}
            {requestType === 'Room Change' && (
              <RoomChangeSelectorSection
                loading={loading}
                loadError={loadError}
                activeStay={activeStay}
                floorsList={floorsList}
                sharingOptions={sharingOptions}
                preferredSharing={preferredSharing}
                selectedFloor={selectedFloor}
                selectedRoomNo={selectedRoomNo}
                selectedBed={selectedBed}
                roomsOnSelectedFloor={roomsOnSelectedFloor}
                activeRoomOption={activeRoomOption}
                onSelectSharing={handleSelectSharingFilter}
                onSelectFloor={handleSelectFloor}
                onSelectRoom={handleSelectRoom}
                onSelectBed={setSelectedBed}
              />
            )}

            {/* Effective Date */}
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>{t('preferred_effective_date')}</Text>
              <TextInput
                style={styles.textInput}
                value={effectiveDate}
                onChangeText={setEffectiveDate}
                placeholder={t('date_format_yyyy_mm_dd')}
                placeholderTextColor="#94A3B8"
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 200);
                }}
              />
            </View>

            {/* Vacated Time (Vacate Notice) */}
            {requestType === 'Vacate Notice' && (
              <View style={styles.fieldBlock}>
                <Text style={styles.label}>{t('vacated_time_label')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  {['09:00 AM', '11:00 AM', '02:00 PM', '06:00 PM'].map((slot) => {
                    const selected = effectiveTime.trim().toUpperCase() === slot;
                    return (
                      <TouchableOpacity
                        key={slot}
                        onPress={() => setEffectiveTime(slot)}
                        activeOpacity={0.8}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                          backgroundColor: selected ? '#6C2BD9' : '#F1F5F9',
                          borderWidth: 1,
                          borderColor: selected ? '#6C2BD9' : '#E2E8F0',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: selected ? '#FFFFFF' : '#475569',
                          }}
                        >
                          {slot}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TextInput
                  style={styles.textInput}
                  value={effectiveTime}
                  onChangeText={setEffectiveTime}
                  placeholder={t('vacated_time_placeholder')}
                  placeholderTextColor="#94A3B8"
                  onFocus={() => {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 200);
                  }}
                />
              </View>
            )}

            {/* Reason / Notes */}
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>{t('reason_note_to_owner')}</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={reason}
                onChangeText={setReason}
                placeholder={t('describe_requirement_placeholder')}
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 150);
                }}
              />
            </View>
          </ScrollView>

          {/* Footer Submit Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              activeOpacity={0.88}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>{t('submit_request_to_owner')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
