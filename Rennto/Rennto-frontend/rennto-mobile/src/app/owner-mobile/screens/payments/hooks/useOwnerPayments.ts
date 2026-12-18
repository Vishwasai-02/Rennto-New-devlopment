import { useState, useEffect, useContext, useMemo, useCallback } from 'react';
import { Alert, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import BASE_URL, { fetchWithAuth } from '../../../../../config/Api';
import { QUERY_KEYS } from '../../../../../services/query/queryClient';
import { tokenStorage } from '../../../../../services/storage/tokenStorage';
import { useRealtimeEvents } from '../../../../../hooks/useRealtimeEvents';
import { useMaintenance } from '../../../../../context/MaintenanceContext';
import { OwnerAccountContext } from '../../../../../context/OwnerAccountContext';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  axios,
  MONTH_NAMES,
  getDynamicDueDate,
  getDynamicDueDateDisplay,
  resolveUrl,
  validateUpi,
  cleanUpiText,
  processPaymentData,
  filterTenants,
} from '../OwnerPayments.constants';
import { useOwnerBankSetup } from './useOwnerBankSetup';
import { usePaymentVerification } from './usePaymentVerification';
import { useOwnerCashPayments } from './useOwnerCashPayments';
import { useOwnerPaymentReminders } from './useOwnerPaymentReminders';
import { useOwnerPaymentDateFilter } from './useOwnerPaymentDateFilter';

async function getStoredOwnerPhone(): Promise<string> {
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
  return phone.trim();
}

const normalizePhoneDigits = (raw?: string | null): string =>
  String(raw || '').replace(/\D/g, '').slice(-10);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useOwnerPayments() {
  const { t } = useLanguage();
  const { maintenanceMode } = useMaintenance();
  const isReadOnly = maintenanceMode === 'READ_ONLY';
  const { selectedAccount } = useContext(OwnerAccountContext);

  const queryClient = useQueryClient();
  const [fallbackPhone, setFallbackPhone] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const selectedPhone = normalizePhoneDigits(selectedAccount?.phone);
  const phoneNumber = selectedPhone || fallbackPhone;

  const rawPropertyId = String(selectedAccount?.id || selectedAccount?.propertyId || '').trim();
  const propertyCode = rawPropertyId.startsWith('PRP-') ? rawPropertyId : '';
  const propertyId = !propertyCode && UUID_REGEX.test(rawPropertyId) ? rawPropertyId : '';
  const propertyScope = propertyCode || propertyId || 'all';
  const propertyQueryParam = propertyCode
    ? `&property_code=${encodeURIComponent(propertyCode)}`
    : propertyId
      ? `&property_id=${encodeURIComponent(propertyId)}`
      : '';

  useEffect(() => {
    if (selectedPhone) {
      setFallbackPhone(selectedPhone);
      return;
    }
    let cancelled = false;
    getStoredOwnerPhone().then((p) => {
      if (!cancelled) setFallbackPhone(normalizePhoneDigits(p));
    });
    return () => {
      cancelled = true;
    };
  }, [selectedPhone, selectedAccount?.id]);

  const paymentsQuery = useQuery({
    queryKey: QUERY_KEYS.ownerPayments(phoneNumber || 'default', propertyScope),
    enabled: Boolean(phoneNumber),
    queryFn: async ({ signal }) => {
      const activeRole = await tokenStorage.getActiveRole();
      const storedPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
      if (activeRole !== 'OWNER' || (storedPhone && storedPhone !== phoneNumber)) {
        return [];
      }
      const response = await axios
        .get(
          `${BASE_URL}/api/owner-payments/${encodeURIComponent(phoneNumber)}/?size=100${propertyQueryParam}`,
          { signal }
        )
        .catch(() => null);
      return Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.data)
          ? response.data.data
          : [];
    },
  });

  const expensesQuery = useQuery({
    queryKey: QUERY_KEYS.ownerExpenses(phoneNumber || 'default', propertyScope),
    enabled: Boolean(phoneNumber),
    queryFn: async () => {
      const activeRole = await tokenStorage.getActiveRole();
      const storedPhone = normalizePhoneDigits(await AsyncStorage.getItem('ownerPhone'));
      if (activeRole !== 'OWNER' || (storedPhone && storedPhone !== phoneNumber)) {
        return [];
      }
      const response = await fetchWithAuth(
        `${BASE_URL}/api/owner-expenses/${encodeURIComponent(phoneNumber)}/`
      ).catch(() => null);
      const data = await response?.json()?.catch(() => null);
      return response && response.ok && data && Array.isArray(data.expenses) ? data.expenses : [];
    },
  });

  const [actionLoading, setActionLoading] = useState(false);
  const paymentHistory = paymentsQuery.data ?? [];
  const expenses = expensesQuery.data ?? [];
  const loading = paymentsQuery.isLoading || actionLoading;

  const { tenantData, computedVerificationQueue, stats } = useMemo(() => {
    if (!Array.isArray(paymentHistory) || paymentHistory.length === 0) {
      return {
        tenantData: [],
        computedVerificationQueue: [],
        stats: {
          collected: 0,
          pending: 0,
          tenants: 0,
          collectedCount: 0,
          pendingCount: 0,
          cashCount: 0,
        },
      };
    }
    const processed = processPaymentData(paymentHistory);
    return {
      tenantData: processed.uiData,
      computedVerificationQueue: processed.queue,
      stats: processed.stats,
    };
  }, [paymentHistory]);

  const setTenantData = useCallback(
    (_updater: any) => {
      if (phoneNumber) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.ownerPayments(phoneNumber, propertyScope),
        });
      }
    },
    [phoneNumber, propertyScope, queryClient]
  );

  const setPaymentHistory = useCallback((_h: any) => {}, []);

  useRealtimeEvents({ enabled: Boolean(phoneNumber), intervalMs: 4000 });

  const totalPaidHistory = (Array.isArray(paymentHistory) ? paymentHistory : []).reduce(
    (sum, item) => {
      const statusUpper = String(item.status || '').toUpperCase();
      const txTypeUpper = String(item.transaction_type || 'PAYMENT').toUpperCase();
      const amt = Number(item.amount || 0);
      if (statusUpper === 'SUCCESS' || statusUpper === 'PAID') {
        return txTypeUpper === 'REFUND' ? sum - amt : sum + amt;
      }
      return sum;
    },
    0
  );
  const totalIncome = Math.max(0, totalPaidHistory > 0 ? totalPaidHistory : Number(stats.collected || 0));
  const totalExpenses = (Array.isArray(expenses) ? expenses : []).reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
  const netProfit = totalIncome - totalExpenses;

  const fetchPayments = useCallback(
    async (_isBackground = false) => {
      const phone = phoneNumber || normalizePhoneDigits(await getStoredOwnerPhone());
      if (!phone) return;
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.ownerPayments(phone, propertyScope),
      });
      setRefreshing(false);
    },
    [phoneNumber, propertyScope, queryClient]
  );

  const fetchExpenses = useCallback(async () => {
    const phone = phoneNumber || normalizePhoneDigits(await getStoredOwnerPhone());
    if (!phone) return;
    await queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.ownerExpenses(phone, propertyScope),
    });
  }, [phoneNumber, propertyScope, queryClient]);

  const [showPendingModal, setShowPendingModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [fadeAnim] = useState(() => new Animated.Value(1));
  const [pulseAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchPayments(false), fetchExpenses()]);
    setRefreshing(false);
  };

  const {
    selectedMonth,
    setSelectedMonth,
    filterTab,
    setFilterTab,
    selectedDate,
    setSelectedDate,
    filterByDate,
    setFilterByDate,
    handleSelectDate,
    handleClearDateFilter,
    handleMonthChange,
    handleSelectMonth,
    filteredTenants,
    dueTenants,
  } = useOwnerPaymentDateFilter({ tenantData });

  const {
    selectedTenant,
    setSelectedTenant,
    customMessage,
    setCustomMessage,
    showMessageModal,
    setShowMessageModal,
    showCashPartialModal,
    setShowCashPartialModal,
    cashPartialData,
    setCashPartialData,
    handleFullCashPaid,
    handleMarkAsCashPaid,
    handleSendMessage,
    handleConfirmCashPartial,
  } = useOwnerCashPayments({
    checkReadOnly,
    setTenantData,
  });

  const {
    selectedProof,
    setSelectedProof,
    showVerifyModal,
    setShowVerifyModal,
    showPartialPaymentModal,
    setShowPartialPaymentModal,
    showRejectModal,
    setShowRejectModal,
    selectedRejectProof,
    setSelectedRejectProof,
    rejectionReason,
    setRejectionReason,
    verificationQueue,
    setVerificationQueue,
    selectedScreenshot,
    setSelectedScreenshot,
    partialPaymentData,
    setPartialPaymentData,
    handleVerifyPayment,
    handleRejectPayment,
    submitRejectPayment,
    handleSetReminder,
  } = usePaymentVerification({
    checkReadOnly,
    fetchPayments,
  });

  function checkReadOnly() {
    isReadOnly &&
      Alert.alert(
        t('maintenance_mode_title'),
        t('maintenance_readonly_action_msg')
      );
    return isReadOnly;
  }

  const { handleSendReminder, handleSendReminderToAll } = useOwnerPaymentReminders({
    checkReadOnly,
    tenantData,
    selectedMonth,
    setLoading: setActionLoading,
  });

  return {
    loading,
    refreshing,
    onRefresh,
    tenantData,
    stats,
    selectedMonth,
    selectedDate,
    filterByDate,
    handleSelectDate,
    handleClearDateFilter,
    handleMonthChange,
    handleSelectMonth,
    filterTab,
    setFilterTab,
    filteredTenants,
    dueTenants,
    verificationQueue: verificationQueue.length > 0 ? verificationQueue : computedVerificationQueue,
    phoneNumber,
    fadeAnim,
    showPendingModal,
    setShowPendingModal,
    showMessageModal,
    setShowMessageModal,
    selectedTenant,
    setSelectedTenant,
    customMessage,
    setCustomMessage,
    handleSendMessage,
    showVerifyModal,
    setShowVerifyModal,
    selectedProof,
    setSelectedProof,
    selectedScreenshot,
    setSelectedScreenshot,
    showPartialPaymentModal,
    setShowPartialPaymentModal,
    partialPaymentData,
    setPartialPaymentData,
    isEditMode,
    setIsEditMode,
    showCashPartialModal,
    setShowCashPartialModal,
    cashPartialData,
    setCashPartialData,
    showRejectModal,
    setShowRejectModal,
    rejectionReason,
    setRejectionReason,
    handleSendReminder,
    handleSendReminderToAll,
    handleFullCashPaid,
    handleMarkAsCashPaid,
    handleVerifyPayment,
    handleRejectPayment,
    submitRejectPayment,
    handleSetReminder,
    handleConfirmCashPartial,
    expenses,
    paymentHistory,
    setPaymentHistory,
    fetchExpenses,
    fetchPayments,
    totalIncome,
    totalExpenses,
    netProfit,
  };
}
