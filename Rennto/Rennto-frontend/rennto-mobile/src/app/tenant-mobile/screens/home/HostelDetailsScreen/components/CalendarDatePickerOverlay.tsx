import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  formatDateToDDMMYYYY,
  formatLocalDate,
  parseCalendarDate,
} from './bookingDateUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';

const MONTH_KEYS = [
  'month_january',
  'month_february',
  'month_march',
  'month_april',
  'month_may',
  'month_june',
  'month_july',
  'month_august',
  'month_september',
  'month_october',
  'month_november',
  'month_december',
] as const;

const SHORT_MONTH_KEYS = [
  'short_jan',
  'short_feb',
  'short_mar',
  'short_apr',
  'short_may',
  'short_jun',
  'short_jul',
  'short_aug',
  'short_sep',
  'short_oct',
  'short_nov',
  'short_dec',
] as const;

const WEEK_DAY_KEYS = [
  'wk_sun',
  'wk_mon',
  'wk_tue',
  'wk_wed',
  'wk_thu',
  'wk_fri',
  'wk_sat',
] as const;

type PickerMode = 'calendar' | 'month' | 'year';

export interface CalendarDatePickerOverlayProps {
  visible: boolean;
  title?: string;
  selectedDate: string;
  minDate: Date;
  maxDate: Date;
  onSelectDate: (isoDate: string) => void;
  onClose: () => void;
}

function normalizeStartOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function CalendarDatePickerOverlay({
  visible,
  title,
  selectedDate,
  minDate,
  maxDate,
  onSelectDate,
  onClose,
}: CalendarDatePickerOverlayProps) {
  const { t } = useLanguage();
  const displayTitle = title || t('select_date_title');
  const normalizedMin = useMemo(() => normalizeStartOfDay(minDate), [minDate]);
  const normalizedMax = useMemo(() => normalizeStartOfDay(maxDate), [maxDate]);
  const today = useMemo(() => normalizeStartOfDay(new Date()), []);

  const parsedSelected = useMemo(
    () => parseCalendarDate(selectedDate),
    [selectedDate]
  );

  const initialAnchor = useMemo(() => {
    if (parsedSelected) return parsedSelected;
    if (today < normalizedMin) return normalizedMin;
    if (today > normalizedMax) return normalizedMax;
    return today;
  }, [parsedSelected, today, normalizedMin, normalizedMax]);

  const [viewYear, setViewYear] = useState<number>(initialAnchor.getFullYear());
  const [viewMonthIndex, setViewMonthIndex] = useState<number>(initialAnchor.getMonth());
  const [mode, setMode] = useState<PickerMode>('calendar');

  useEffect(() => {
    if (visible) {
      setViewYear(initialAnchor.getFullYear());
      setViewMonthIndex(initialAnchor.getMonth());
      setMode('calendar');
    }
  }, [visible, initialAnchor]);

  if (!visible) return null;

  const minYear = normalizedMin.getFullYear();
  const minMonth = normalizedMin.getMonth();
  const maxYear = normalizedMax.getFullYear();
  const maxMonth = normalizedMax.getMonth();

  const canGoPrevMonth =
    viewYear > minYear || (viewYear === minYear && viewMonthIndex > minMonth);
  const canGoNextMonth =
    viewYear < maxYear || (viewYear === maxYear && viewMonthIndex < maxMonth);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonthIndex === 0) {
      setViewYear((y) => y - 1);
      setViewMonthIndex(11);
    } else {
      setViewMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (viewMonthIndex === 11) {
      setViewYear((y) => y + 1);
      setViewMonthIndex(0);
    } else {
      setViewMonthIndex((m) => m + 1);
    }
  };

  const handleSelectYear = (year: number) => {
    let nextMonth = viewMonthIndex;
    if (year === minYear && nextMonth < minMonth) nextMonth = minMonth;
    if (year === maxYear && nextMonth > maxMonth) nextMonth = maxMonth;
    setViewYear(year);
    setViewMonthIndex(nextMonth);
    setMode('calendar');
  };

  const handleSelectMonth = (monthIdx: number) => {
    setViewMonthIndex(monthIdx);
    setMode('calendar');
  };

  const handleSelectDay = (day: number) => {
    const picked = new Date(viewYear, viewMonthIndex, day);
    if (picked < normalizedMin || picked > normalizedMax) return;
    onSelectDate(formatLocalDate(picked));
    onClose();
  };

  const isTodaySelectable = today >= normalizedMin && today <= normalizedMax;
  const handleSelectToday = () => {
    if (!isTodaySelectable) return;
    onSelectDate(formatLocalDate(today));
    onClose();
  };

  const daysInMonth = new Date(viewYear, viewMonthIndex + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonthIndex, 1).getDay();

  const yearsList: number[] = [];
  if (maxYear <= today.getFullYear()) {
    for (let y = maxYear; y >= minYear; y--) yearsList.push(y);
  } else {
    for (let y = minYear; y <= maxYear; y++) yearsList.push(y);
  }

  const displaySelected = parsedSelected
    ? formatDateToDDMMYYYY(formatLocalDate(parsedSelected))
    : t('dd_mm_yyyy_placeholder');

  return (
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="calendar" size={18} color="#7C3AED" />
            </View>
            <View>
              <Text style={styles.title}>{displayTitle}</Text>
              <Text style={styles.subtitle}>{t('selected_colon')} {displaySelected}</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Month & Year Navigator */}
        <View style={styles.navBar}>
          <TouchableOpacity
            onPress={handlePrevMonth}
            disabled={!canGoPrevMonth || mode !== 'calendar'}
            style={[
              styles.navArrowBtn,
              (!canGoPrevMonth || mode !== 'calendar') && styles.navArrowDisabled,
            ]}
            activeOpacity={0.7}
          >
            <Ionicons
              name="chevron-back"
              size={18}
              color={!canGoPrevMonth || mode !== 'calendar' ? '#CBD5E1' : '#334155'}
            />
          </TouchableOpacity>

          <View style={styles.monthYearPills}>
            <TouchableOpacity
              style={[styles.selectorPill, mode === 'month' && styles.selectorPillActive]}
              onPress={() => setMode((m) => (m === 'month' ? 'calendar' : 'month'))}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.selectorPillText,
                  mode === 'month' && styles.selectorPillTextActive,
                ]}
              >
                {t(MONTH_KEYS[viewMonthIndex])}
              </Text>
              <Ionicons
                name={mode === 'month' ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={mode === 'month' ? '#FFFFFF' : '#6D28D9'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.selectorPill, mode === 'year' && styles.selectorPillActive]}
              onPress={() => setMode((m) => (m === 'year' ? 'calendar' : 'year'))}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.selectorPillText,
                  mode === 'year' && styles.selectorPillTextActive,
                ]}
              >
                {viewYear}
              </Text>
              <Ionicons
                name={mode === 'year' ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={mode === 'year' ? '#FFFFFF' : '#6D28D9'}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleNextMonth}
            disabled={!canGoNextMonth || mode !== 'calendar'}
            style={[
              styles.navArrowBtn,
              (!canGoNextMonth || mode !== 'calendar') && styles.navArrowDisabled,
            ]}
            activeOpacity={0.7}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={!canGoNextMonth || mode !== 'calendar' ? '#CBD5E1' : '#334155'}
            />
          </TouchableOpacity>
        </View>

        {/* Body */}
        {mode === 'year' && (
          <ScrollView
            style={styles.gridScroll}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.modeHint}>{t('select_year_label')}</Text>
            <View style={styles.optionGrid}>
              {yearsList.map((yr) => {
                const isSelectedYear = yr === viewYear;
                return (
                  <View key={yr} style={styles.optionCell}>
                    <TouchableOpacity
                      style={[
                        styles.optionButton,
                        isSelectedYear && styles.optionButtonActive,
                      ]}
                      onPress={() => handleSelectYear(yr)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.optionButtonText,
                          isSelectedYear && styles.optionButtonTextActive,
                        ]}
                      >
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}

        {mode === 'month' && (
          <View>
            <Text style={styles.modeHint}>{t('select_month_year', { year: String(viewYear) })}</Text>
            <View style={styles.optionGrid}>
              {SHORT_MONTH_KEYS.map((labelKey, mIdx) => {
                const label = t(labelKey);
                const monthStart = new Date(viewYear, mIdx, 1);
                const monthEnd = new Date(viewYear, mIdx + 1, 0);
                const isDisabled =
                  monthEnd < normalizedMin || monthStart > normalizedMax;
                const isSelectedMonth = mIdx === viewMonthIndex;

                return (
                  <View key={label} style={styles.optionCell}>
                    <TouchableOpacity
                      disabled={isDisabled}
                      style={[
                        styles.optionButton,
                        isSelectedMonth && !isDisabled && styles.optionButtonActive,
                        isDisabled && styles.optionButtonDisabled,
                      ]}
                      onPress={() => handleSelectMonth(mIdx)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.optionButtonText,
                          isSelectedMonth && !isDisabled && styles.optionButtonTextActive,
                          isDisabled && styles.optionButtonTextDisabled,
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {mode === 'calendar' && (
          <>
            <View style={styles.weekRow}>
              {WEEK_DAY_KEYS.map((dayKey) => (
                <View key={dayKey} style={styles.dayHeaderCell}>
                  <Text style={styles.dayHeaderText}>{t(dayKey)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.datesGrid}>
              {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                <View key={`empty-${idx}`} style={styles.emptyCell} />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const cellDate = new Date(viewYear, viewMonthIndex, day);
                const isDisabled =
                  cellDate < normalizedMin || cellDate > normalizedMax;
                const isSelected =
                  Boolean(parsedSelected) &&
                  parsedSelected!.getFullYear() === viewYear &&
                  parsedSelected!.getMonth() === viewMonthIndex &&
                  parsedSelected!.getDate() === day;
                const isCurrentDay =
                  today.getFullYear() === viewYear &&
                  today.getMonth() === viewMonthIndex &&
                  today.getDate() === day;

                return (
                  <TouchableOpacity
                    key={`day-${day}`}
                    disabled={isDisabled}
                    style={[
                      styles.dateCell,
                      isSelected && styles.dateCellSelected,
                      isCurrentDay && !isSelected && styles.dateCellToday,
                      isDisabled && styles.dateCellDisabled,
                    ]}
                    onPress={() => handleSelectDay(day)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dateText,
                        isSelected && styles.dateTextSelected,
                        isCurrentDay && !isSelected && !isDisabled && styles.dateTextToday,
                        isDisabled && styles.dateTextDisabled,
                      ]}
                    >
                      {day}
                    </Text>
                    {isCurrentDay && !isSelected && !isDisabled && (
                      <View style={styles.todayDot} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          {isTodaySelectable && (
            <TouchableOpacity
              style={styles.todayBtn}
              onPress={handleSelectToday}
              activeOpacity={0.75}
            >
              <Ionicons name="today-outline" size={15} color="#7C3AED" />
              <Text style={styles.todayBtnText}>
                {t('today')} ({formatDateToDDMMYYYY(formatLocalDate(today))})
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onClose}
            activeOpacity={0.75}
          >
            <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    zIndex: 999,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navArrowDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#F1F5F9',
  },
  monthYearPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  selectorPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  selectorPillText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#5B21B6',
  },
  selectorPillTextActive: {
    color: '#FFFFFF',
  },
  modeHint: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 10,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gridScroll: {
    maxHeight: 230,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: 10,
  },
  optionCell: {
    width: '33.3333%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  optionButton: {
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionButtonActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  optionButtonDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#F1F5F9',
    opacity: 0.45,
  },
  optionButtonText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#334155',
  },
  optionButtonTextActive: {
    color: '#FFFFFF',
  },
  optionButtonTextDisabled: {
    color: '#94A3B8',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  dayHeaderCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dayHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.4,
  },
  datesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  emptyCell: {
    width: '14.2857%',
    aspectRatio: 1,
    marginVertical: 1,
  },
  dateCell: {
    width: '14.2857%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    marginVertical: 1,
    position: 'relative',
  },
  dateCellSelected: {
    backgroundColor: '#7C3AED',
  },
  dateCellToday: {
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
    backgroundColor: '#F5F3FF',
  },
  dateCellDisabled: {
    opacity: 0.35,
  },
  dateText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  dateTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dateTextToday: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  dateTextDisabled: {
    color: '#94A3B8',
  },
  todayDot: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C3AED',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  todayBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  todayBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6D28D9',
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
});
