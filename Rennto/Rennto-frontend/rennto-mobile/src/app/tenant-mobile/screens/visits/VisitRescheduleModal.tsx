import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScheduledVisitItem } from '../../../../services/api/bookingApi';
import { CalendarDatePickerOverlay } from '../home/HostelDetailsScreen/components/CalendarDatePickerOverlay';
import {
  formatDateToDDMMYYYY,
  parseCalendarDate,
} from '../home/HostelDetailsScreen/components/bookingDateUtils';
import styles from './TenantVisitHistoryScreen.styles';
import { useLanguage } from '../../../../utils/LanguageContext';
import { localizeSlotTitle } from '../../../../utils/translations/domainLabels';

interface VisitRescheduleModalProps {
  rescheduleTarget: ScheduledVisitItem | null;
  newSelectedDay: string;
  setNewSelectedDay: (day: string) => void;
  newSelectedSlot: string;
  setNewSelectedSlot: (slot: string) => void;
  isRescheduling: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const VisitRescheduleModal: React.FC<VisitRescheduleModalProps> = ({
  rescheduleTarget,
  newSelectedDay,
  setNewSelectedDay,
  newSelectedSlot,
  setNewSelectedSlot,
  isRescheduling,
  onClose,
  onConfirm,
}) => {
  const { t } = useLanguage();
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const { minDate, maxDate } = useMemo(() => {
    const now = new Date();
    return {
      minDate: now,
      maxDate: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
    };
  }, []);
  const displayDate = parseCalendarDate(newSelectedDay)
    ? formatDateToDDMMYYYY(newSelectedDay)
    : newSelectedDay || t('select_date');

  return (
    <Modal
      visible={Boolean(rescheduleTarget)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('reschedule_visit_btn')} 📅</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#4B5563" />
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSub}>
            {t('choose_new_day_time_for_property', {
              property: rescheduleTarget?.propertyName || t('default_hostel_title'),
            })}
          </Text>

          <Text style={styles.pickerSectionTitle}>{t('select_visit_date_label')}</Text>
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
              marginBottom: 14,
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

          <Text style={styles.pickerSectionTitle}>{t('select_time_slot')}</Text>
          {[
            { id: 'Morning (9 - 12 PM)', slotKey: 'morning_slot' },
            { id: 'Afternoon (1 - 4 PM)', slotKey: 'afternoon_slot' },
            { id: 'Evening (5 - 8 PM)', slotKey: 'evening_slot' },
          ].map((slot) => {
            const active = newSelectedSlot === slot.id;
            return (
              <TouchableOpacity
                key={slot.id}
                style={[styles.slotCard, active && styles.slotCardActive]}
                onPress={() => setNewSelectedSlot(slot.id)}
              >
                <Text style={[styles.slotCardText, active && styles.slotCardTextActive]}>
                  {localizeSlotTitle(t(slot.slotKey as any), t)}
                </Text>
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? '#7C3AED' : '#9CA3AF'}
                />
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={[styles.confirmRescheduleBtn, isRescheduling && { opacity: 0.7 }]}
            onPress={onConfirm}
            disabled={isRescheduling}
            activeOpacity={0.85}
          >
            {isRescheduling ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.confirmRescheduleBtnText}>{t('confirm_new_schedule_btn')}</Text>
            )}
          </TouchableOpacity>
        </View>

        <CalendarDatePickerOverlay
          visible={showCalendarPicker}
          title={t('select_visit_date_label')}
          selectedDate={parseCalendarDate(newSelectedDay) ? newSelectedDay : ''}
          minDate={minDate}
          maxDate={maxDate}
          onSelectDate={(isoDate) => setNewSelectedDay(isoDate)}
          onClose={() => setShowCalendarPicker(false)}
        />
      </View>
    </Modal>
  );
};
