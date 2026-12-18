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
import { PropertyItem } from '../../types';
import { ExistingTenantUploadSection } from './ExistingTenantUploadSection';
import { ExistingTenantFloorBedSection } from './ExistingTenantFloorBedSection';
import { ExistingTenantRentDateSection } from './ExistingTenantRentDateSection';
import { useExistingTenantModal } from './useExistingTenantModal';
import { CalendarDatePickerOverlay } from './CalendarDatePickerOverlay';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import { localizeBedText, localizeFloorText, localizeRoomText } from '../../../../../../utils/translations/domainLabels';

export interface HostelExistingTenantModalProps {
  visible: boolean;
  onClose: () => void;
  propertyTitle: string;
  property?: PropertyItem;
  onSubmitSuccess?: (createdRequest?: any) => void;
  onSwitchToNew?: () => void;
}

export function HostelExistingTenantModal({
  visible,
  onClose,
  propertyTitle,
  property,
  onSubmitSuccess,
  onSwitchToNew,
}: HostelExistingTenantModalProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const maxMoveInDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const minMoveInDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setFullYear(d.getFullYear() - 10);
    return d;
  }, []);

  const handleCloseModal = () => {
    setShowDatePicker(false);
    onClose();
  };

  const {
    selectedFloor,
    selectedRoom,
    selectedBed,
    setSelectedBed,
    monthlyRentInput,
    setMonthlyRentInput,
    checkInDate,
    setCheckInDate,
    aadharId,
    setAadharId,
    aadharFrontFile,
    aadharBackFile,
    paymentFile,
    loadingBackendData,
    isSubmitting,
    currentUserPhone,
    currentUserName,
    detectedAllotment,
    floorsList,
    activeFloor,
    activeRoom,
    dateValidation,
    handlePickDocument,
    handleFloorChange,
    handleRoomChange,
    handleSubmit,
  } = useExistingTenantModal({
    visible,
    onClose: handleCloseModal,
    property,
    onSubmitSuccess,
  });

  const ownerDisplayName = property?.ownerName || property?.ownerPhone || t('owner_label');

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
          handleCloseModal();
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
              handleCloseModal();
            }}
          />
          <View style={s.bottomModalContent}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{t('existing_resident_allocation')}</Text>
              <TouchableOpacity style={s.closeBtn} onPress={handleCloseModal} activeOpacity={0.7}>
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
              {/* Building & Owner Banner */}
              <View style={s.buildingBanner}>
                <Ionicons name="business" size={18} color="#7C3AED" />
                <View style={{ flex: 1 }}>
                  <Text style={s.buildingBannerText} numberOfLines={1}>
                    {propertyTitle}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#6D28D9', marginTop: 1 }}>
                    {t('owner_label')}: {ownerDisplayName}
                  </Text>
                </View>
                {loadingBackendData && <ActivityIndicator size="small" color="#7C3AED" />}
              </View>

              {/* Detected Pre-allotment Banner */}
              {detectedAllotment && (
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderWidth: 1,
                    borderColor: '#86EFAC',
                    borderRadius: 10,
                    padding: 12,
                    marginBottom: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Ionicons name="checkmark-circle" size={22} color="#15803D" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#15803D' }}>
                      {t('allocated_bed_found_title')} 🎉
                    </Text>
                    <Text style={{ fontSize: 11, color: '#166534', marginTop: 2, lineHeight: 16 }}>
                      {t('allocated_bed_found_desc', {
                        floor: localizeFloorText(detectedAllotment.floorName, t),
                        room: localizeRoomText(detectedAllotment.roomNo, t),
                        bed: localizeBedText(detectedAllotment.bedLabel, t),
                      })}
                    </Text>
                  </View>
                </View>
              )}

              {/* Switch to New Booking Form Option */}
              {onSwitchToNew && (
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
                    onClose();
                    setTimeout(() => {
                      onSwitchToNew();
                    }, 250);
                  }}
                >
                  <Ionicons name="swap-horizontal" size={14} color="#7C3AED" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>
                    {t('new_tenant_switch_booking')} →
                  </Text>
                </TouchableOpacity>
              )}

              {/* 1, 2, 3. Floor, Room & Bed Selection */}
              <ExistingTenantFloorBedSection
                floorsList={floorsList}
                loadingBackendData={loadingBackendData}
                selectedFloor={selectedFloor}
                selectedRoom={selectedRoom}
                selectedBed={selectedBed}
                activeFloor={activeFloor}
                activeRoom={activeRoom}
                currentUserPhone={currentUserPhone}
                currentUserName={currentUserName}
                onSelectFloor={handleFloorChange}
                onSelectRoom={handleRoomChange}
                onSelectBed={setSelectedBed}
              />

              {/* 4. Monthly Payment & Check-in Date */}
              {selectedFloor !== '' && selectedRoom !== '' && selectedBed !== '' && (
                <ExistingTenantRentDateSection
                  monthlyRentInput={monthlyRentInput}
                  setMonthlyRentInput={setMonthlyRentInput}
                  checkInDate={checkInDate}
                  setCheckInDate={setCheckInDate}
                  dateValidation={dateValidation}
                  onOpenCalendar={() => setShowDatePicker(true)}
                />
              )}

              {/* 5. Verification & Uploads Subcomponent */}
              {selectedFloor !== '' && selectedRoom !== '' && selectedBed !== '' && (
                <ExistingTenantUploadSection
                  aadharId={aadharId}
                  setAadharId={setAadharId}
                  aadharFrontFile={aadharFrontFile}
                  aadharBackFile={aadharBackFile}
                  paymentFile={paymentFile}
                  onPickDocument={handlePickDocument}
                />
              )}
            </ScrollView>

            {/* Fixed Footer: Submit Button */}
            <View
              style={[
                s.fixedModalFooter,
                { paddingBottom: Math.max(insets.bottom, 18) },
              ]}
            >
              <TouchableOpacity
                style={[s.submitBtn, isSubmitting && s.submitBtnDisabled]}
                activeOpacity={0.85}
                disabled={isSubmitting}
                onPress={handleSubmit}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.submitBtnText}>{t('submit_existing_resident_details')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <CalendarDatePickerOverlay
          visible={showDatePicker}
          title={t('select_movein_date')}
          selectedDate={checkInDate}
          minDate={minMoveInDate}
          maxDate={maxMoveInDate}
          onSelectDate={setCheckInDate}
          onClose={() => setShowDatePicker(false)}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}
