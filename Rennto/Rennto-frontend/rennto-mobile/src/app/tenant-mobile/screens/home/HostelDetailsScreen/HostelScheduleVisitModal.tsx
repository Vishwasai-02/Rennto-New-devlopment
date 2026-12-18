import React, { useState, useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CalendarDatePickerOverlay } from './components/CalendarDatePickerOverlay';
import { formatDateToDDMMYYYY, parseCalendarDate } from './components/bookingDateUtils';
import { styles as s } from './HostelScheduleVisitModal.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeSlotTitle } from '../../../../../utils/translations/domainLabels';

export interface HostelScheduleVisitModalProps {
  visible: boolean;
  selectedDate: string;
  selectedSlot: string;
  onSelectDate: (d: string) => void;
  onSelectSlot: (s: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function HostelScheduleVisitModal({
  visible,
  selectedDate,
  selectedSlot,
  onSelectDate,
  onSelectSlot,
  onClose,
  onConfirm,
}: HostelScheduleVisitModalProps) {
  const { t } = useLanguage();
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const { minDate, maxDate } = useMemo(() => {
    const now = new Date();
    return {
      minDate: now,
      maxDate: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
    };
  }, []);
  const displayDate = parseCalendarDate(selectedDate)
    ? formatDateToDDMMYYYY(selectedDate)
    : selectedDate || t('select_date');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.modalOverlay}>
        <View style={s.modalSheet}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>{t('schedule_hostel_visit_title')}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#4B5563" />
            </TouchableOpacity>
          </View>

          <Text style={s.modalSub}>{t('choose_preferred_day_time_tour')}</Text>

          <Text style={{ fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 8 }}>
            {t('select_visit_date_label')}
          </Text>
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#F5F3FF',
              borderWidth: 1.5,
              borderColor: '#DDD6FE',
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 12,
              marginBottom: 16,
            }}
            onPress={() => setShowCalendarPicker(true)}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="calendar-outline" size={19} color="#7C3AED" />
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#111827' }}>
                {displayDate}
              </Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#7C3AED' }}>
              {t('change')}
            </Text>
          </TouchableOpacity>

          <Text style={{ fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 8 }}>
            {t('select_time_slot')}
          </Text>
          <View style={s.pillsRow}>
            {['Morning (9 - 12 PM)', 'Afternoon (1 - 4 PM)', 'Evening (5 - 8 PM)'].map((slot) => {
              const active = selectedSlot === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  style={[s.datePill, active && s.datePillActive]}
                  onPress={() => onSelectSlot(slot)}
                >
                  <Text style={[s.datePillText, active && s.datePillTextActive]}>
                    {localizeSlotTitle(slot.split(' ')[0], t)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={s.confirmButton}
            activeOpacity={0.85}
            onPress={onConfirm}
          >
            <Text style={s.confirmButtonText}>{t('confirm_schedule_visit_btn')}</Text>
          </TouchableOpacity>
        </View>

        <CalendarDatePickerOverlay
          visible={showCalendarPicker}
          title={t('select_visit_date_label')}
          selectedDate={parseCalendarDate(selectedDate) ? selectedDate : ''}
          minDate={minDate}
          maxDate={maxDate}
          onSelectDate={(isoDate) => onSelectDate(isoDate)}
          onClose={() => setShowCalendarPicker(false)}
        />
      </View>
    </Modal>
  );
}

export default HostelScheduleVisitModal;
