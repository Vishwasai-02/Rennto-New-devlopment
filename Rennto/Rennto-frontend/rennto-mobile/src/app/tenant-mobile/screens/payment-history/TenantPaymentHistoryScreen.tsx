import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import { useLanguage } from '../../../../utils/LanguageContext';
import { bookingApi } from '../../../../services/api/bookingApi';
import { styles } from './TenantPaymentHistoryScreen.styles';

export interface PaymentItem {
  id: string;
  title: string;
  property: string;
  amount: string;
  numericAmount: number;
  date: string;
  status: 'Paid' | 'Pending';
  method: string;
  receiptNo: string;
}

const TENANT_PAYMENT_HISTORY_KEY = '@tenant_payment_history';

function formatPaymentDate(rawDate?: string): string {
  if (!rawDate) return '';
  const dt = new Date(rawDate);
  if (Number.isNaN(dt.getTime())) return String(rawDate);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export interface TenantPaymentHistoryScreenProps {
  navigation?: any;
  onBack?: () => void;
}

export function TenantPaymentHistoryScreen({
  navigation: navProp,
  onBack,
}: TenantPaymentHistoryScreenProps) {
  const navHook = useNavigation<any>();
  const navigation = navProp || navHook;
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [refreshing, setRefreshing] = useState(false);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [summarySubtitle, setSummarySubtitle] = useState<string>('');
  const [stayInfo, setStayInfo] = useState<{ propertyName: string; room: string } | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(TENANT_PAYMENT_HISTORY_KEY)
      .then((cachedPayments) => {
        if (cachedPayments) {
          try {
            const parsed = JSON.parse(cachedPayments);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setPayments(parsed);
            }
          } catch {}
        }
      })
      .catch(() => {});

    AsyncStorage.getItem('@tenant_profile_data')
      .then((cached) => {
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed.currentPropertyName || parsed.currentRoom) {
              setStayInfo({
                propertyName: parsed.currentPropertyName || '',
                room: parsed.currentRoom || '',
              });
            }
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const fetchPaymentHistory = useCallback(async () => {
    try {
      const [paymentsRes, joiningRes] = await Promise.allSettled([
        bookingApi.getMyPaymentHistory(),
        bookingApi.getMyJoiningRequests(),
      ]);

      const mapped: PaymentItem[] = [];
      const seenKeys = new Set<string>();
      let latestStayLabel = '';

      const serverPayments: any[] =
        paymentsRes.status === 'fulfilled'
          ? paymentsRes.value.data?.data ?? paymentsRes.value.data ?? []
          : [];

      if (Array.isArray(serverPayments)) {
        serverPayments.forEach((tx) => {
          const amt = parseFloat(String(tx.amount ?? '0')) || 0;
          const propName = tx.propertyName || 'Hostel';
          const room = tx.roomNumber || '';
          const roomLabel = room ? `${propName} • ${t('room') || 'Room'} ${room}` : propName;
          const isPaid = String(tx.status || '').toLowerCase() !== 'pending';
          if (!latestStayLabel && (isPaid || tx.isVacated)) {
            latestStayLabel = roomLabel;
          }

          const dedupeKey = String(tx.joiningRequestId || tx.transactionId || tx.id);
          if (tx.joiningRequestId) seenKeys.add(String(tx.joiningRequestId));
          if (tx.transactionId) seenKeys.add(String(tx.transactionId));
          seenKeys.add(dedupeKey);

          mapped.push({
            id: String(tx.id),
            title: tx.title || (tx.paymentType === 'Advance' ? 'Move-In Advance Payment' : 'Move-In Rent Payment'),
            property: roomLabel,
            amount: `₹${amt.toLocaleString('en-IN')}`,
            numericAmount: isPaid ? amt : 0,
            date: formatPaymentDate(tx.date),
            status: isPaid ? 'Paid' : 'Pending',
            method: tx.transactionId
              ? `${tx.paymentMethod || 'UPI'} • ${tx.transactionId}`
              : tx.paymentMethod || 'Online / UPI',
            receiptNo: tx.receiptNo || `REC-${String(tx.id).slice(0, 8).toUpperCase()}`,
          });
        });
      }

      const list: any[] =
        joiningRes.status === 'fulfilled'
          ? joiningRes.value.data?.data ?? joiningRes.value.data ?? []
          : [];

      if (Array.isArray(list)) {
        list.forEach((req) => {
          const reqId = String(req.id || '');
          if (reqId && seenKeys.has(reqId)) return;

          const paidAmt = parseFloat(req.paidAmount || '0');
          const rentAmt = parseFloat(req.monthlyRent || '0');
          const propName = req.propertyName || 'Hostel';
          const room = req.currentRoom || req.roomNumber || '';
          const bed = req.currentBed || req.bedNumber || '';
          const hasAllottedStay = Boolean(room || bed);
          const isVacated = req.status === 'Withdrawn';
          const roomLabel = room ? `${propName} • ${t('room') || 'Room'} ${room}` : propName;

          if (!latestStayLabel && (req.status === 'Approved' || isVacated || paidAmt > 0)) {
            latestStayLabel = roomLabel;
          }

          if (paidAmt > 0 || (req.paymentStatus && req.paymentStatus !== 'Pending')) {
            if (reqId) seenKeys.add(reqId);
            mapped.push({
              id: reqId,
              title: req.paymentType === 'Advance' ? 'Move-In Advance Payment' : 'Move-In Rent Payment',
              property: roomLabel,
              amount: `₹${paidAmt.toLocaleString('en-IN')}`,
              numericAmount: paidAmt,
              date: formatPaymentDate(req.paidAt || req.updatedAt || req.createdAt || ''),
              status: 'Paid',
              method: req.paymentTransactionId ? `UPI • ${req.paymentTransactionId}` : 'Online / UPI',
              receiptNo: `REC-${reqId.slice(0, 8).toUpperCase()}`,
            });
          } else if (
            (req.status === 'Approved' || (isVacated && hasAllottedStay)) &&
            rentAmt > 0
          ) {
            if (reqId) seenKeys.add(reqId);
            mapped.push({
              id: `due-${reqId}`,
              title: isVacated ? 'Monthly Rent Record' : 'Monthly Rent Due',
              property: roomLabel,
              amount: `₹${rentAmt.toLocaleString('en-IN')}`,
              numericAmount: 0,
              date: formatPaymentDate(req.checkInDate || req.updatedAt || req.createdAt || ''),
              status: 'Pending',
              method: isVacated ? 'Past Stay' : 'Awaiting Payment',
              receiptNo: `INV-${reqId.slice(0, 8).toUpperCase()}`,
            });
          }
        });
      }

      if (mapped.length > 0 || (paymentsRes.status === 'fulfilled' && joiningRes.status === 'fulfilled')) {
        setPayments(mapped);
        AsyncStorage.setItem(TENANT_PAYMENT_HISTORY_KEY, JSON.stringify(mapped)).catch(() => {});
      }
      if (latestStayLabel) {
        setSummarySubtitle(latestStayLabel);
      }
    } catch {
      // keep current state on network failure
    }
  }, [t]);

  useEffect(() => {
    fetchPaymentHistory();
  }, [fetchPaymentHistory]);

  useFocusEffect(
    useCallback(() => {
      fetchPaymentHistory();
    }, [fetchPaymentHistory])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchPaymentHistory();
    } finally {
      setRefreshing(false);
    }
  };

  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.numericAmount, 0);
  const hasPending = payments.some((p) => p.status === 'Pending');

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('TenantProfile');
    }
  };

  const handleDownload = (receiptNo: string) => {
    Alert.alert(t('receipt_downloaded_title'), t('receipt_saved_downloads_msg', { receiptNo }));
  };

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#6D28D9" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.75}>
              <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>{t('payment_history') || 'Payment History'}</Text>
              <Text style={styles.headerSubtitle}>{t('rent_invoices_receipts') || 'Rent invoices & transaction receipts'}</Text>
            </View>
          </View>
        </View>

        {/* Dynamic Summary Banner - only shown when there are real payments */}
        {payments.length > 0 && (
          <View style={styles.summaryBanner}>
            <View>
              <Text style={styles.summaryText}>
                {t('total_paid') || 'Total Paid'}: ₹{totalPaid.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.summarySub}>
                {summarySubtitle ||
                  (stayInfo?.propertyName
                    ? `${stayInfo.propertyName}${stayInfo.room ? ` • ${t('room') || 'Room'} ${stayInfo.room}` : ''}`
                    : '') ||
                  (t('no_active_stay_yet') || 'No active hostel payments yet')}
              </Text>
            </View>
            <View style={styles.badgePaid}>
              <Text style={styles.badgePaidText}>
                {hasPending ? (t('pending') || 'Pending') : (t('all_cleared') || 'All Cleared')}
              </Text>
            </View>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          payments.length === 0 && { flexGrow: 1, justifyContent: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6D28D9']} />}
      >
        {payments.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../assets/images/empty_payments.png')}
            title={t('no_payment_history') || 'No Payment History'}
            subtitle={t('no_payment_history_sub') || 'Your past rent payments, security deposits, and downloadable receipts will appear here.'}
          />
        ) : (
          payments.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardAmount}>{item.amount}</Text>
              </View>
              <Text style={styles.propertyText}>{item.property}</Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={styles.badgePaid}>
                  <Text style={styles.badgePaidText}>✓ {item.status}</Text>
                </View>
                <Text style={styles.metaText}>{item.method}</Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaText}>{item.date} • {item.receiptNo}</Text>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={() => handleDownload(item.receiptNo)}
                  activeOpacity={0.7}
                >
                  <Feather name="download" size={13} color="#6D28D9" />
                  <Text style={styles.downloadText}>{t('download') || 'Download'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

export default TenantPaymentHistoryScreen;
