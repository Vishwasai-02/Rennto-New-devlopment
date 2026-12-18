import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import BASE_URL, { fetchWithAuth } from '../../../../config/Api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../../../../utils/LanguageContext';
import styles from './OwnerExpenseHistoryScreen.styles';

const CATEGORY_FILTERS = [
  'All',
  'Maintenance',
  'Electricity',
  'Water',
  'Internet',
  'Cleaning',
];

export default function OwnerExpenseHistoryScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const { t } = useLanguage();
  const [expenseList, setExpenseList] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('All');

  const fetchExpenses = useCallback(async () => {
    try {
      let phone = (await AsyncStorage.getItem('ownerPhone')) || '';
      if (!phone) {
        const uRaw = await AsyncStorage.getItem('@owner_user');
        if (uRaw) {
          try {
            const u = JSON.parse(uRaw);
            phone = u.mobile || u.phone || '';
          } catch {}
        }
      }
      if (!phone) return;
      const response = await fetchWithAuth(
        `${BASE_URL}/api/owner-expenses/${encodeURIComponent(phone)}/?size=100`
      ).catch(() => null);
      const data = await response?.json()?.catch(() => null);
      if (response && response.ok) {
        const list = Array.isArray(data?.expenses)
          ? data.expenses
          : Array.isArray(data?.data)
            ? data.data
            : [];
        setExpenseList(list);
      } else {
        setExpenseList([]);
      }
    } catch (e) {
      console.log('Error fetching expenses:', e);
      setExpenseList([]);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchExpenses();
  };

  const getCategoryIcon = (cat: string) => {
    const lower = (cat || '').toLowerCase();
    if (lower.includes('electric')) return { name: 'flash-outline', color: '#D97706', bg: '#FEF3C7' };
    if (lower.includes('water') || lower.includes('tanker')) return { name: 'water-outline', color: '#0284C7', bg: '#E0F2FE' };
    if (lower.includes('wifi') || lower.includes('internet')) return { name: 'wifi-outline', color: '#7C3AED', bg: '#F5F3FF' };
    if (lower.includes('clean') || lower.includes('sanitat')) return { name: 'sparkles-outline', color: '#059669', bg: '#ECFDF5' };
    return { name: 'construct-outline', color: '#DC2626', bg: '#FEF2F2' };
  };

  const filteredExpenses = expenseList.filter((item) => {
    if (selectedFilter === 'All') return true;
    return (item.category || '').toLowerCase().includes(selectedFilter.toLowerCase());
  });

  const totalExpenseAmount = filteredExpenses.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: statusBarHeight + 12, paddingBottom: 16 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={22} color="#1E293B" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          {t('Expense History') || 'Expense History'}
        </Text>

        <TouchableOpacity
          style={styles.headerAddBtn}
          onPress={() => navigation.navigate('AddExpense', { onRefresh: fetchExpenses })}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={styles.headerAddBtnText}>{t('Add New') || 'Add New'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          filteredExpenses.length === 0 && { flexGrow: 1, justifyContent: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7C3AED']} />
        }
      >
        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>{t('Total Expenses') || 'Total Expenses'}</Text>
            <Text style={styles.summaryValue}>₹{totalExpenseAmount.toLocaleString()}</Text>
          </View>
          <View style={styles.summaryBadge}>
            <Text style={styles.summaryBadgeText}>
              {filteredExpenses.length} {t('records') || 'Records'}
            </Text>
          </View>
        </View>

        {/* Category Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {CATEGORY_FILTERS.map((cat) => {
            const active = selectedFilter === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedFilter(cat)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Expense Records List */}
        {filteredExpenses.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../assets/images/empty_payments.png')}
            title={t('No expenses recorded') || 'No Expenses Recorded'}
            subtitle={t('Tap + Add New to record your property expenses.') || 'Tap the Add New button above to record electricity, maintenance, or repair costs.'}
            actionLabel="+ Add New Expense"
            onAction={() => navigation?.navigate?.('OwnerExpense')}
          />
        ) : (
          <View style={styles.listContainer}>
            {filteredExpenses.map((item, index) => {
              const iconConfig = getCategoryIcon(item.category);
              return (
                <View key={item.id || index} style={styles.expenseCard}>
                  <View style={[styles.categoryIconWrap, { backgroundColor: iconConfig.bg }]}>
                    <Ionicons name={iconConfig.name as any} size={22} color={iconConfig.color} />
                  </View>
                  <View style={styles.expenseInfo}>
                    <Text style={styles.expenseCategory}>{item.category || 'Expense'}</Text>
                    {item.description ? (
                      <Text style={styles.expenseDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                    ) : null}
                    <Text style={styles.expenseDate}>{item.date || 'Recent'}</Text>
                  </View>
                  <View style={styles.expenseRight}>
                    <Text style={styles.expenseAmount}>
                      -₹{Number(item.amount || 0).toLocaleString()}
                    </Text>
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() =>
                        navigation.navigate('OwnerExpense', {
                          expense: item,
                          onRefresh: fetchExpenses,
                        })
                      }
                      activeOpacity={0.7}
                    >
                      <Text style={styles.editBtnText}>{t('Edit') || 'Edit'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

