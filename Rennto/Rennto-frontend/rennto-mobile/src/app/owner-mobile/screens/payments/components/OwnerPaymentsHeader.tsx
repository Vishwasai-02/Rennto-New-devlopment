import React from 'react';
import { View, Text, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import styles from '../OwnerPaymentsScreen.styles';
import { MONTH_NAMES } from '../OwnerPayments.constants';

interface OwnerPaymentsHeaderProps {
  selectedMonth: string;
  selectedDate?: Date;
  filterByDate?: boolean;
  onClearDateFilter?: () => void;
  handleMonthChange: (direction: number) => void;
  onOpenMonthPicker?: () => void;
  t: (key: string) => string;
}

export const OwnerPaymentsHeader: React.FC<OwnerPaymentsHeaderProps> = ({
  selectedMonth,
  selectedDate,
  filterByDate = false,
  onClearDateFilter,
  handleMonthChange,
  onOpenMonthPicker,
  t,
}) => {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44) + 10;

  const displayDateText = filterByDate && selectedDate
    ? `${selectedDate.getDate()} ${MONTH_NAMES[selectedDate.getMonth()].slice(0, 3)} ${selectedDate.getFullYear()}`
    : selectedMonth;

  return (
    <LinearGradient
      colors={['#6C2BD9', '#7C3AED', '#8B5CF6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: topPadding }]}
    >
      {/* Top Bar: Title & Active UPI */}
      <View style={styles.headerTop}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {t('Payments') || 'Payments & Revenue'}
          </Text>

          <View style={styles.activeUpiBadge}>
            <Ionicons name="shield-checkmark" size={13} color="#4ADE80" />
            <Text style={styles.activeUpiText} numberOfLines={1}>
              Cashfree Integrated
            </Text>
          </View>
        </View>
      </View>

      {/* Calendar Row with Edit QR Placed in the Same Row */}
      <View style={styles.monthSelectorWrapper}>
        <View style={styles.calendarRow}>
          {/* Month Navigator */}
          <View style={styles.monthSelector}>
            <TouchableOpacity
              onPress={() => {
                onClearDateFilter?.();
                handleMonthChange(-1);
              }}
              style={styles.monthChevronBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onOpenMonthPicker}
              style={styles.monthCenterBtn}
              activeOpacity={0.7}
            >
              <Ionicons
                name={filterByDate ? 'today' : 'calendar-outline'}
                size={16}
                color={filterByDate ? '#FDE047' : '#E9D5FF'}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.monthText} numberOfLines={1}>
                {displayDateText}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onClearDateFilter?.();
                handleMonthChange(1);
              }}
              style={styles.monthChevronBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
};

export default OwnerPaymentsHeader;
