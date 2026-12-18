import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../HostelBookNowModals.styles';
import { SharingType, RoomPlan } from '../hostel.data';
import { formatDateToDDMMYYYY } from './bookingDateUtils';
import { useNewTenantModal } from './useNewTenantModal';
import { NewTenantSummarySection } from './NewTenantSummarySection';
import { CalendarDatePickerOverlay } from './CalendarDatePickerOverlay';
import { useLanguage } from '../../../../../../utils/LanguageContext';

export interface HostelNewTenantModalProps {
  visible: boolean;
  onClose: () => void;
  propertyTitle: string;
  selectedSharing: SharingType;
  isAcSelected: boolean;
  hasAcSupport?: boolean;
  hasNonAcSupport?: boolean;
  monthlyPrice: number;
  acExtraCharge?: number;
  availablePlans?: RoomPlan[];
  propertyId?: string;
  property?: any;
  onSubmitSuccess?: (createdRequest?: any) => void;
  onSwitchToExisting?: () => void;
  isFullyOccupied?: boolean;
}

export function HostelNewTenantModal({
  visible,
  onClose,
  propertyTitle,
  selectedSharing,
  isAcSelected,
  hasAcSupport = true,
  hasNonAcSupport = true,
  monthlyPrice,
  acExtraCharge = 0,
  availablePlans,
  propertyId,
  property,
  onSubmitSuccess,
  onSwitchToExisting,
  isFullyOccupied = false,
}: HostelNewTenantModalProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const minCheckInDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const maxCheckInDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }, []);

  const {
    effectiveAcSupport,
    effectiveNonAcSupport,
    acMode,
    setAcModeOverride,
    plans,
    checkInDate,
    setCheckInDate,
    sharingPreference,
    setSharingOverride,
    isSubmitting,
    handleModalClose,
    dateValidation,
    quickDates,
    dynamicMonthlyRent,
    handleConfirmBooking,
  } = useNewTenantModal({
    onClose: () => {
      setShowDatePicker(false);
      onClose();
    },
    propertyTitle,
    selectedSharing,
    isAcSelected,
    hasAcSupport,
    hasNonAcSupport,
    monthlyPrice,
    availablePlans,
    propertyId,
    property,
    onSubmitSuccess,
    isFullyOccupied,
  });

  const displayCheckInDate = formatDateToDDMMYYYY(checkInDate);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => {
        if (showDatePicker) {
          setShowDatePicker(false);
        } else {
          handleModalClose();
        }
      }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={s.bottomOverlay}>
          <Pressable
            style={s.backdropTouchable}
            onPress={() => {
              Keyboard.dismiss();
              handleModalClose();
            }}
          />
          <View style={s.bottomModalContent}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{t('book_hostel_title')}</Text>
              <TouchableOpacity style={s.closeBtn} onPress={handleModalClose} activeOpacity={0.7}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={s.modalScrollView}
              contentContainerStyle={s.modalScrollContent}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              bounces={true}
              scrollEventThrottle={16}
            >
              {/* Building Banner */}
              <View style={s.buildingBanner}>
                <Ionicons name="business" size={18} color="#7C3AED" />
                <Text style={s.buildingBannerText} numberOfLines={1}>
                  {propertyTitle}
                </Text>
              </View>

              {/* Switch to Existing Tenant Option */}
              {onSwitchToExisting && (
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    alignSelf: 'flex-start',
                    backgroundColor: '#F5F3FF',
                    borderWidth: 1,
                    borderColor: '#DDD6FE',
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    marginBottom: 16,
                    gap: 6,
                  }}
                  activeOpacity={0.8}
                  onPress={() => {
                    handleModalClose();
                    setTimeout(() => {
                      onSwitchToExisting();
                    }, 250);
                  }}
                >
                  <Ionicons name="swap-horizontal" size={14} color="#7C3AED" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>
                    {t('existing_resident_select_floor_bed')}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Fully Occupied Notice Banner */}
              {isFullyOccupied && (
                <View
                  style={{
                    backgroundColor: '#FEF2F2',
                    borderColor: '#FCA5A5',
                    borderWidth: 1,
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Ionicons name="alert-circle" size={18} color="#DC2626" />
                  <Text style={{ fontSize: 12, color: '#B91C1C', fontWeight: '700', flex: 1 }}>
                    {t('all_beds_sharing_occupied_msg')}
                  </Text>
                </View>
              )}

              {/* Check-in Date */}
              <View style={s.fieldSection}>
                <Text style={s.fieldLabel}>{t('checkin_date_format_label')}</Text>
                <TouchableOpacity
                  style={[
                    s.datePickerTrigger,
                    checkInDate.length >= 10 && !dateValidation.isValid && s.datePickerTriggerError,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => {
                    Keyboard.dismiss();
                    setShowDatePicker(true);
                  }}
                >
                  <Text
                    style={
                      displayCheckInDate
                        ? s.datePickerValueText
                        : s.datePickerPlaceholderText
                    }
                  >
                    {displayCheckInDate || t('dd_mm_yyyy_placeholder')}
                  </Text>
                  <View style={s.datePickerIconBadge}>
                    <Ionicons name="calendar-outline" size={16} color="#6D28D9" />
                    <Text style={s.datePickerIconText}>{t('calendar_label')}</Text>
                  </View>
                </TouchableOpacity>

                {/* Inline Date Validation Feedback */}
                {checkInDate.length >= 10 && !dateValidation.isValid && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
                    <Ionicons name="alert-circle" size={15} color="#EF4444" />
                    <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '500', flex: 1 }}>
                      {dateValidation.error}
                    </Text>
                  </View>
                )}

                {dateValidation.isValid && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
                    <Ionicons name="checkmark-circle" size={15} color="#10B981" />
                    <Text style={{ fontSize: 12, color: '#059669', fontWeight: '600' }}>
                      {dateValidation.formattedPreview}
                    </Text>
                  </View>
                )}

                {/* Quick Date Chips */}
                <View style={[s.chipsRow, { marginTop: 10 }]}>
                  {quickDates.map((opt) => {
                    const isActive = checkInDate === opt.date;
                    return (
                      <TouchableOpacity
                        key={opt.label}
                        style={[s.chip, isActive && s.activeChip]}
                        onPress={() => setCheckInDate(opt.date)}
                      >
                        <Text style={[s.chipText, isActive && s.activeChipText]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <NewTenantSummarySection
                propertyTitle={propertyTitle}
                checkInDate={checkInDate}
                effectiveAcSupport={effectiveAcSupport}
                effectiveNonAcSupport={effectiveNonAcSupport}
                acMode={acMode}
                acExtraCharge={acExtraCharge}
                plans={plans}
                sharingPreference={sharingPreference}
                dynamicMonthlyRent={dynamicMonthlyRent}
                onSelectAcMode={setAcModeOverride}
                onSelectSharing={setSharingOverride}
              />
            </ScrollView>

            {/* Fixed Footer: Always Visible Request to Join Button */}
            <View
              style={[
                s.fixedModalFooter,
                { paddingBottom: Math.max(insets.bottom, 18) },
              ]}
            >
              <TouchableOpacity
                style={[
                  s.submitBtn,
                  (isSubmitting || isFullyOccupied) && s.submitBtnDisabled,
                  isFullyOccupied && { backgroundColor: '#9CA3AF' },
                ]}
                activeOpacity={0.85}
                disabled={isSubmitting || isFullyOccupied}
                onPress={handleConfirmBooking}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.submitBtnText}>
                    {isFullyOccupied ? t('fully_occupied_no_beds_btn') : t('request_to_join')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <CalendarDatePickerOverlay
          visible={showDatePicker}
          title={t('select_checkin_date')}
          selectedDate={checkInDate}
          minDate={minCheckInDate}
          maxDate={maxCheckInDate}
          onSelectDate={setCheckInDate}
          onClose={() => setShowDatePicker(false)}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}
