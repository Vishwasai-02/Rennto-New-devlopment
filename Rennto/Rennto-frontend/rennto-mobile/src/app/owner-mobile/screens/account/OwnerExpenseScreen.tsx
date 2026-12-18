import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator, Platform, StatusBar, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import COLORS from '../../../../theme/colors';
import BASE_URL, { fetchWithAuth } from '../../../../config/Api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMaintenance } from '../../../../context/MaintenanceContext';
import { useLanguage } from '../../../../utils/LanguageContext';
import styles from './OwnerExpenseScreen.styles';

const COMMON_CATEGORIES = [
  'Maintenance',
  'Electricity',
  'Water',
  'Internet',
  'Cleaning',
  'Other',
];

export default function OwnerExpenseScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const { t } = useLanguage();
  const { maintenanceMode } = useMaintenance();
  const isReadOnly = maintenanceMode === 'READ_ONLY';
  const expenseToEdit = route?.params?.expense;
  const isEditMode = !!expenseToEdit;

  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState(expenseToEdit?.category || '');
  const [amount, setAmount] = useState(expenseToEdit?.amount ? String(expenseToEdit.amount) : '');
  const [description, setDescription] = useState(expenseToEdit?.description || '');
  const [date, setDate] = useState(expenseToEdit?.date || new Date().toISOString().split('T')[0]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const getValidDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  const handleSaveExpense = async () => {
    if (!category || !amount || !date) {
      Alert.alert(t('error'), t('fill_all_required_fields'));
      return;
    }

    try {
      setLoading(true);
      const ownerId = await AsyncStorage.getItem('selectedAccountId');

      const url = isEditMode
        ? `${BASE_URL}/api/update-expense/${expenseToEdit.id}/`
        : `${BASE_URL}/api/add-expense/`;
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await fetchWithAuth(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner_id: ownerId,
          category,
          amount: parseFloat(amount),
          date,
          description,
        }),
      });

      if (!res || !res.ok) {
        const errBody = await res?.json().catch(() => null);
        Alert.alert(t('error'), errBody?.message || errBody?.error || t('failed_save_expense_retry'));
        return;
      }

      if (route.params?.onRefresh) {
        route.params.onRefresh();
      }

      Alert.alert(
        t('success'),
        isEditMode ? t('expense_updated_success') : t('expense_added_success'),
        [
          {
            text: t('ok'),
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      console.error('Save expense error:', error);
      Alert.alert(t('error'), error?.message || t('unable_save_expense_now'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#FFFFFF', paddingTop: statusBarHeight + 12, paddingBottom: 16 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_PRIMARY} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditMode ? (t('edit_expense') || 'Edit Expense') : (t('add_expense') || 'Add Expense')}
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('OwnerExpenseHistory')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4 }}
          activeOpacity={0.7}
        >
          <Ionicons name="receipt-outline" size={20} color={COLORS.PRIMARY || '#7C3AED'} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.PRIMARY || '#7C3AED' }}>
            {t('History') || 'History'}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formCard}>
          {/* Category Selection */}
          <Text style={styles.label}>{t('category_label') || 'Category *'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {COMMON_CATEGORIES.map((cat) => {
              const selected = category.toLowerCase() === cat.toLowerCase();
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.tabBtn,
                    {
                      paddingVertical: 7,
                      paddingHorizontal: 12,
                      borderRadius: 10,
                      backgroundColor: selected ? (COLORS.PRIMARY || '#7C3AED') : '#F1F5F9',
                      flex: 0,
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: selected ? '#FFF' : '#64748B' }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TextInput
            style={styles.input}
            placeholder={t('category_placeholder') || 'Or type custom category'}
            placeholderTextColor="#9E9E9E"
            value={category}
            onChangeText={setCategory}
          />

          {/* Amount */}
          <Text style={styles.label}>{t('amount_label') || 'Amount (₹) *'}</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            placeholderTextColor="#9E9E9E"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />

          {/* Date */}
          <Text style={styles.label}>{t('date_format_label') || 'Date *'}</Text>
          <TouchableOpacity onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
            <View pointerEvents="none">
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9E9E9E"
                value={date}
                editable={false}
              />
            </View>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={getValidDate(date)}
              mode="date"
              display="default"
              onChange={(event, dateValue) => {
                setShowDatePicker(false);
                if (dateValue) {
                  setDate(dateValue.toISOString().split('T')[0]);
                }
              }}
            />
          )}

          {/* Description */}
          <Text style={styles.label}>{t('description_optional_label') || 'Description (Optional)'}</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={t('description_placeholder') || 'Details about the expense...'}
            placeholderTextColor="#9E9E9E"
            multiline
            numberOfLines={4}
            value={description}
            onChangeText={setDescription}
          />

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitBtn, (loading || isReadOnly) && styles.submitBtnDisabled]}
            onPress={handleSaveExpense}
            disabled={loading || isReadOnly}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitBtnText}>
                {isReadOnly
                  ? (t('unavailable_maintenance') || 'Unavailable During Maintenance')
                  : (isEditMode ? (t('update_expense') || 'Update Expense') : (t('save_expense') || 'Save Expense'))}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
