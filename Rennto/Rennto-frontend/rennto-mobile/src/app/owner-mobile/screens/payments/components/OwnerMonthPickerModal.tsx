import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styles from '../OwnerPaymentsScreen.styles';
import { MONTH_NAMES } from '../OwnerPayments.constants';

interface OwnerMonthPickerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMonth: string;
  selectedDate: Date;
  filterByDate: boolean;
  onSelectDate: (date: Date) => void;
  onSelectMonth: (monthYear: string) => void;
  onClearDateFilter: () => void;
  t: (key: string) => string;
}

export const OwnerMonthPickerModal: React.FC<OwnerMonthPickerModalProps> = ({
  visible,
  onClose,
  selectedMonth,
  selectedDate,
  filterByDate,
  onSelectDate,
  onSelectMonth,
  onClearDateFilter,
  t,
}) => {
  const today = new Date();
  const currentRealYear = today.getFullYear();
  const currentRealMonthIndex = today.getMonth();

  const parseMonthYear = () => {
    if (!selectedMonth) return { year: currentRealYear, monthIndex: currentRealMonthIndex };
    const parts = selectedMonth.split(' ');
    const mName = parts[0];
    const y = parseInt(parts[1], 10);
    const mIdx = MONTH_NAMES.findIndex((m) => m.toLowerCase() === mName?.toLowerCase());
    return {
      year: isNaN(y) ? currentRealYear : y,
      monthIndex: mIdx >= 0 ? mIdx : currentRealMonthIndex,
    };
  };

  const [viewYear, setViewYear] = useState<number>(currentRealYear);
  const [viewMonthIndex, setViewMonthIndex] = useState<number>(currentRealMonthIndex);

  useEffect(() => {
    if (visible) {
      const { year, monthIndex } = parseMonthYear();
      setViewYear(year);
      setViewMonthIndex(monthIndex);
    }
  }, [visible, selectedMonth]);

  const handlePrevMonth = () => {
    setViewMonthIndex((prev) => {
      if (prev === 0) {
        setViewYear((y) => y - 1);
        return 11;
      }
      return prev - 1;
    });
  };

  const handleNextMonth = () => {
    setViewMonthIndex((prev) => {
      if (prev === 11) {
        setViewYear((y) => y + 1);
        return 0;
      }
      return prev + 1;
    });
  };

  const handleDatePress = (day: number) => {
    const newDate = new Date(viewYear, viewMonthIndex, day);
    onSelectDate(newDate);
    onClose();
  };

  const handleViewWholeMonth = () => {
    onSelectMonth(`${MONTH_NAMES[viewMonthIndex]} ${viewYear}`);
    onClearDateFilter();
    onClose();
  };

  const handleJumpToToday = () => {
    const now = new Date();
    onSelectDate(now);
    onClose();
  };

  // Calendar calculations
  const daysInMonth = new Date(viewYear, viewMonthIndex + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonthIndex, 1).getDay(); // 0 is Sun

  const WEEK_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.monthPickerModalOverlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.monthPickerModalCard}>
              {/* Header */}
              <View style={styles.monthPickerHeader}>
                <View style={styles.monthPickerTitleBox}>
                  <View style={styles.monthPickerIconCircle}>
                    <Ionicons name="calendar" size={20} color="#7C3AED" />
                  </View>
                  <View>
                    <Text style={styles.monthPickerTitle}>
                      {t('Select Date') || 'Select Date'}
                    </Text>
                    <Text style={styles.monthPickerSubtitle}>
                      {t('Pick any date to filter payments') || 'Pick any date to filter payments'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.monthPickerCloseBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Month & Year Navigator */}
              <View style={styles.yearNavigator}>
                <TouchableOpacity
                  onPress={handlePrevMonth}
                  style={styles.yearNavBtn}
                  activeOpacity={0.7}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Ionicons name="chevron-back" size={20} color="#334155" />
                </TouchableOpacity>
                <Text style={styles.yearText}>
                  {MONTH_NAMES[viewMonthIndex]} {viewYear}
                </Text>
                <TouchableOpacity
                  onPress={handleNextMonth}
                  style={styles.yearNavBtn}
                  activeOpacity={0.7}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Ionicons name="chevron-forward" size={20} color="#334155" />
                </TouchableOpacity>
              </View>

              {/* Weekday Headers */}
              <View style={styles.calendarWeekRow}>
                {WEEK_DAYS.map((day) => (
                  <View key={day} style={styles.calendarDayHeaderCell}>
                    <Text style={styles.calendarDayHeaderText}>{day}</Text>
                  </View>
                ))}
              </View>

              {/* Dates Grid */}
              <View style={styles.calendarDatesGrid}>
                {/* Empty cells for offset */}
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <View key={`empty-${i}`} style={styles.calendarDateCellEmpty} />
                ))}

                {/* Days of Month */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const isSelected =
                    filterByDate &&
                    selectedDate &&
                    selectedDate.getDate() === day &&
                    selectedDate.getMonth() === viewMonthIndex &&
                    selectedDate.getFullYear() === viewYear;
                  const isCurrentDay =
                    today.getDate() === day &&
                    today.getMonth() === viewMonthIndex &&
                    today.getFullYear() === viewYear;

                  return (
                    <TouchableOpacity
                      key={`day-${day}`}
                      style={[
                        styles.calendarDateCell,
                        isSelected && styles.calendarDateCellSelected,
                        isCurrentDay && !isSelected && styles.calendarDateCellToday,
                      ]}
                      onPress={() => handleDatePress(day)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.calendarDateText,
                          isSelected && styles.calendarDateTextSelected,
                          isCurrentDay && !isSelected && styles.calendarDateTextToday,
                        ]}
                      >
                        {day}
                      </Text>
                      {isCurrentDay && !isSelected && <View style={styles.calendarTodayDot} />}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Footer Actions */}
              <View style={styles.monthPickerFooter}>
                <TouchableOpacity
                  style={[
                    styles.monthPickerCurrentMonthBtn,
                    !filterByDate && { backgroundColor: '#EDE9FE', borderColor: '#7C3AED' },
                  ]}
                  onPress={handleViewWholeMonth}
                  activeOpacity={0.7}
                >
                  <Ionicons name="calendar-outline" size={16} color="#7C3AED" style={{ marginRight: 6 }} />
                  <Text style={styles.monthPickerCurrentMonthText}>
                    {t('All Month') || 'All Month'} ({MONTH_NAMES[viewMonthIndex].slice(0, 3)})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.monthPickerCurrentMonthBtn,
                    { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
                  ]}
                  onPress={handleJumpToToday}
                  activeOpacity={0.7}
                >
                  <Ionicons name="today-outline" size={16} color="#334155" style={{ marginRight: 6 }} />
                  <Text style={[styles.monthPickerCurrentMonthText, { color: '#334155' }]}>
                    {t('Today') || 'Today'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default OwnerMonthPickerModal;
