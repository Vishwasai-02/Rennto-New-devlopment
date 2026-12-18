import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Platform,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { CalendarDatePickerOverlay } from '../HostelDetailsScreen/components/CalendarDatePickerOverlay';
import { formatDateToDDMMYYYY } from '../HostelDetailsScreen/components/bookingDateUtils';
import { styles as s } from './ScheduleVisitScreen.styles';
import { TIME_SLOTS, useScheduleVisit } from './useScheduleVisit';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeSlotTitle } from '../../../../../utils/translations/domainLabels';

export interface ScheduleVisitScreenProps {
  navigation?: any;
  route?: any;
  onBack?: () => void;
}

export function ScheduleVisitScreen({
  navigation,
  route,
  onBack,
}: ScheduleVisitScreenProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { minDate, maxDate } = useMemo(() => {
    const now = new Date();
    return {
      minDate: now,
      maxDate: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
    };
  }, []);
  const {
    scrollViewRef,
    phoneInputRef,
    keyboardHeight,
    selectedDay,
    setSelectedDay,
    showCalendarPicker,
    setShowCalendarPicker,
    selectedSlot,
    setSelectedSlot,
    name,
    setName,
    phone,
    setPhone,
    isSubmitting,
    scrollToInputs,
    title,
    address,
    img,
    cleanOwnerName,
    handleBack,
    handleConfirm,
  } = useScheduleVisit({ navigation, route, onBack });

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View
        style={[
          { flex: 1 },
          Platform.OS === 'android' && keyboardHeight > 0 && { paddingBottom: keyboardHeight },
        ]}
      >
        <FocusAwareStatusBar barStyle="dark-content" />

        {/* Header */}
        <View style={[s.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={s.backButton} onPress={handleBack} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={20} color="#111827" />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{t('schedule_visit')}</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[s.scrollContent, { paddingBottom: 120 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hostel Summary Card */}
          <View style={s.propertyCard}>
            <Image source={img} style={s.propertyImage} />
            <View style={s.propertyInfo}>
              <Text style={s.propertyTitle} numberOfLines={1}>
                {title}
              </Text>
              <Text style={s.propertyLocation} numberOfLines={1}>
                {address}
              </Text>
              <Text style={s.propertyRating}>
                {t('guided_tour_by', { owner: cleanOwnerName || t('hostel_caretaker_label') })}
              </Text>
            </View>
          </View>

          {/* 1. Calendar Date Selection */}
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>{t('visit_step1_select_visit_date')}</Text>
            <Text style={s.sectionSubtitle}>{t('when_take_property_tour')}</Text>
            <TouchableOpacity
              style={s.datePickerButton}
              onPress={() => {
                Keyboard.dismiss();
                setShowCalendarPicker(true);
              }}
              activeOpacity={0.8}
            >
              <View style={s.datePickerLeft}>
                <Ionicons name="calendar-outline" size={20} color="#7C3AED" />
                <Text style={s.datePickerValue}>
                  {formatDateToDDMMYYYY(selectedDay) || t('select_date')}
                </Text>
              </View>
              <Text style={s.datePickerHint}>{t('change')}</Text>
            </TouchableOpacity>
          </View>

          {/* 2. Slot Selection */}
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>{t('visit_step2_choose_time_slot')}</Text>
            <Text style={s.sectionSubtitle}>{t('select_preferred_timing')}</Text>
            {TIME_SLOTS.map((sl) => {
              const active = selectedSlot === sl.id;
              return (
                <TouchableOpacity
                  key={sl.id}
                  style={[s.slotCard, active && s.slotCardActive]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedSlot(sl.id)}
                >
                  <View>
                    <Text style={[s.slotTitle, active && { color: '#7C3AED' }]}>
                      {localizeSlotTitle(sl.title, t)}
                    </Text>
                    <Text style={s.slotTime}>{sl.time}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? '#7C3AED' : '#9CA3AF'}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 3. Visitor Details */}
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>{t('visit_step3_your_details')}</Text>
            <Text style={s.sectionSubtitle}>{t('for_gate_security_pass')}</Text>

            <View style={s.inputWrap}>
              <Text style={s.inputLabel}>{t('full_name')}</Text>
              <TextInput
                style={s.textInput}
                value={name}
                onChangeText={setName}
                placeholder={t('enter_your_name')}
                placeholderTextColor="#9CA3AF"
                returnKeyType="next"
                onFocus={() => scrollToInputs()}
                onSubmitEditing={() => {
                  phoneInputRef.current?.focus();
                  scrollToInputs();
                }}
              />
            </View>

            <View style={s.inputWrap}>
              <Text style={s.inputLabel}>{t('phone_number_label')}</Text>
              <TextInput
                ref={phoneInputRef}
                style={s.textInput}
                value={phone}
                onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, '').slice(0, 10))}
                keyboardType="phone-pad"
                maxLength={10}
                placeholder={t('enter_10_digit_mobile')}
                placeholderTextColor="#9CA3AF"
                returnKeyType="done"
                onFocus={() => scrollToInputs()}
                onSubmitEditing={Keyboard.dismiss}
              />
            </View>
          </View>
        </ScrollView>

        {/* Bottom Sticky Action Bar */}
        <View
          style={[
            s.bottomBar,
            {
              paddingBottom: keyboardHeight > 0 ? 12 : Math.max(insets.bottom, 16),
            },
          ]}
        >
          <TouchableOpacity
            style={[s.confirmButton, isSubmitting && { opacity: 0.7 }]}
            activeOpacity={0.85}
            onPress={handleConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={s.confirmButtonText}>{t('confirm_schedule_visit_btn')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <CalendarDatePickerOverlay
        visible={showCalendarPicker}
        title={t('select_visit_date_label')}
        selectedDate={selectedDay}
        minDate={minDate}
        maxDate={maxDate}
        onSelectDate={(isoDate) => setSelectedDay(isoDate)}
        onClose={() => setShowCalendarPicker(false)}
      />
    </KeyboardAvoidingView>
  );
}

export default ScheduleVisitScreen;
