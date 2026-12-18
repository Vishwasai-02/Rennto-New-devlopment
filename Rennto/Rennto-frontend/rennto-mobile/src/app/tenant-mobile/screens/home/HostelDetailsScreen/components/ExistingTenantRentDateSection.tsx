import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../HostelBookNowModals.styles';
import { formatDateToDDMMYYYY, formatLocalDate } from './existingTenantUtils';
import type { DateValidationResult } from './bookingDateUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';

export interface ExistingTenantRentDateSectionProps {
  monthlyRentInput: string;
  setMonthlyRentInput: (val: string) => void;
  checkInDate: string;
  setCheckInDate: (val: string) => void;
  dateValidation: DateValidationResult;
  onOpenCalendar: () => void;
}

export function ExistingTenantRentDateSection({
  monthlyRentInput,
  setMonthlyRentInput,
  checkInDate,
  setCheckInDate,
  dateValidation,
  onOpenCalendar,
}: ExistingTenantRentDateSectionProps) {
  const { t } = useLanguage();
  const displayCheckInDate = formatDateToDDMMYYYY(checkInDate);

  return (
    <View
      style={[
        s.fieldSection,
        { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
      ]}
    >
      <Text style={s.fieldLabel}>{t('step4_current_rent_checkin')}</Text>

      {/* Monthly Payment Input */}
      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B', marginBottom: 6 }}>
        {t('what_monthly_rent_question')}
      </Text>
      <TextInput
        style={[s.inputBox, { marginBottom: 14 }]}
        placeholder={t('eg_6500')}
        placeholderTextColor="#94A3B8"
        keyboardType="numeric"
        value={monthlyRentInput}
        onChangeText={(val) => setMonthlyRentInput(val.replace(/[^0-9]/g, ''))}
      />

      {/* Check-in Date Calendar Selector (DD-MM-YYYY) */}
      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B', marginBottom: 6 }}>
        {t('when_moved_into_hostel_question')}
      </Text>
      <TouchableOpacity
        style={[
          s.datePickerTrigger,
          { marginBottom: 6 },
          checkInDate.length >= 10 && !dateValidation.isValid && s.datePickerTriggerError,
        ]}
        activeOpacity={0.75}
        onPress={() => {
          Keyboard.dismiss();
          onOpenCalendar();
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 }}>
          <Ionicons name="alert-circle" size={14} color="#EF4444" />
          <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '500', flex: 1 }}>
            {dateValidation.error}
          </Text>
        </View>
      )}

      {dateValidation.isValid && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 }}>
          <Ionicons name="checkmark-circle" size={14} color="#10B981" />
          <Text style={{ fontSize: 12, color: '#059669', fontWeight: '600' }}>
            {dateValidation.formattedPreview}
          </Text>
        </View>
      )}

      {/* Quick Date Shortcuts */}
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        {[
          { label: t('today'), date: formatLocalDate(new Date()) },
          {
            label: t('first_of_this_month'),
            date: formatLocalDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
          },
          {
            label: t('last_month'),
            date: formatLocalDate(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)),
          },
          {
            label: t('six_months_ago'),
            date: formatLocalDate(new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1)),
          },
        ].map((item) => (
          <TouchableOpacity
            key={item.label}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 8,
              backgroundColor: checkInDate === item.date ? '#EDE9FE' : '#F1F5F9',
              borderWidth: 1,
              borderColor: checkInDate === item.date ? '#7C3AED' : '#E2E8F0',
            }}
            onPress={() => setCheckInDate(item.date)}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '600',
                color: checkInDate === item.date ? '#6D28D9' : '#64748B',
              }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
