import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../OwnerPaymentsScreen.styles';

interface OwnerPaymentHistorySectionProps {
  paymentHistory: any[];
  navigation: any;
  phoneNumber?: string;
  setSelectedScreenshot: (uri: string | null) => void;
  t: (key: string) => string;
}

export const OwnerPaymentHistorySection: React.FC<OwnerPaymentHistorySectionProps> = ({
  paymentHistory,
  navigation,
  phoneNumber,
  setSelectedScreenshot,
  t,
}) => {
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'all' | 'upi' | 'cash' | 'bank'>('all');

  const getMethodMeta = (method: string) => {
    const m = (method || '').toLowerCase();
    if (m.includes('cash')) {
      return { icon: 'cash-outline', label: 'Cash', color: '#16A34A', bg: '#DCFCE7' };
    }
    if (m.includes('net') || m.includes('bank') || m.includes('imps') || m.includes('neft')) {
      return { icon: 'business-outline', label: 'Net Banking', color: '#2563EB', bg: '#DBEAFE' };
    }
    if (m.includes('google') || m.includes('gpay')) {
      return { icon: 'logo-google', label: 'Google Pay', color: '#EA4335', bg: '#FEE2E2' };
    }
    if (m.includes('paytm')) {
      return { icon: 'wallet-outline', label: 'Paytm UPI', color: '#0284C7', bg: '#E0F2FE' };
    }
    return { icon: 'phone-portrait-outline', label: method || 'UPI', color: '#7C3AED', bg: '#F3E8FF' };
  };

  const formatPaymentDate = (dateStr?: string) => {
    if (!dateStr) return 'Recent';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return `${d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })}, ${d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return dateStr;
    }
  };

  const filteredPaymentHistory = (paymentHistory || []).filter((item: any) => {
    if (paymentMethodFilter === 'all') return true;
    const m = (item.payment_method || '').toLowerCase();
    if (paymentMethodFilter === 'cash') return m.includes('cash');
    if (paymentMethodFilter === 'upi') {
      return (
        m.includes('upi') ||
        m.includes('gpay') ||
        m.includes('google') ||
        m.includes('phonepe') ||
        m.includes('paytm') ||
        Boolean(item.payment_screenshot)
      );
    }
    if (paymentMethodFilter === 'bank') {
      return m.includes('bank') || m.includes('neft') || m.includes('imps') || m.includes('transfer');
    }
    return true;
  });

  const handleOpenHistoryScreen = () => {
    navigation.navigate('OwnerPaymentHistory', { phone: phoneNumber });
  };

  return (
    <View style={styles.paymentHistorySection}>
      {/* Header */}
      <View style={styles.paymentHistoryHeader}>
        <TouchableOpacity
          style={styles.paymentHistoryTitleRow}
          onPress={handleOpenHistoryScreen}
          activeOpacity={0.7}
        >
          <View style={styles.paymentHistoryIconWrap}>
            <Ionicons name="receipt-outline" size={18} color="#7C3AED" />
          </View>
          <Text style={styles.paymentHistoryTitle}>
            {t('Payment History') || 'Payment History'}
          </Text>
          <View style={styles.paymentHistoryCountBadge}>
            <Text style={styles.paymentHistoryCountText}>
              {paymentHistory.length}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.paymentHistoryViewAllBtn}
          onPress={handleOpenHistoryScreen}
          activeOpacity={0.7}
        >
          <Text style={styles.paymentHistoryViewAllText}>
            {t('View All') || 'View All'}
          </Text>
          <Ionicons name="chevron-forward" size={14} color="#7C3AED" />
        </TouchableOpacity>
      </View>

      {/* Payment Method Filter Pills */}
      <View style={styles.paymentFilterRow}>
        {[
          { key: 'all', label: t('All') || 'All' },
          { key: 'upi', label: 'UPI' },
          { key: 'cash', label: 'Cash' },
          { key: 'bank', label: 'Bank' },
        ].map((pill) => (
          <TouchableOpacity
            key={pill.key}
            style={[
              styles.paymentFilterPill,
              paymentMethodFilter === pill.key && styles.paymentFilterPillActive,
            ]}
            onPress={() => setPaymentMethodFilter(pill.key as any)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.paymentFilterPillText,
                paymentMethodFilter === pill.key && styles.paymentFilterPillTextActive,
              ]}
            >
              {pill.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Payment Items List (Top 3 shown preview) */}
      <View style={styles.paymentList}>
        {filteredPaymentHistory.slice(0, 3).map((item: any, idx: number) => {
          const meta = getMethodMeta(item.payment_method);
          return (
            <View key={item.id || idx} style={styles.paymentItemCard}>
              <View style={styles.paymentItemTop}>
                <View style={styles.paymentItemLeft}>
                  <View style={[styles.paymentMethodIconWrap, { backgroundColor: meta.bg }]}>
                    <Ionicons name={meta.icon as any} size={18} color={meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.paymentItemTenantName} numberOfLines={1}>
                      {item.tenant_name || 'Tenant'}
                    </Text>
                    <Text style={styles.paymentItemRoomText} numberOfLines={1}>
                      {item.property_name || 'PG'} • Room {item.room_number || '-'}{item.bed_number ? ` (${item.bed_number})` : ''}
                    </Text>
                  </View>
                </View>
                <View style={styles.paymentItemRight}>
                  <Text style={styles.paymentItemAmount}>
                    +₹{Number(item.amount || 0).toLocaleString()}
                  </Text>
                  <View style={styles.paymentStatusBadge}>
                    <Ionicons name="checkmark-circle" size={11} color="#16A34A" />
                    <Text style={styles.paymentStatusText}>
                      {item.status || 'PAID'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.paymentItemBottom}>
                <Text style={styles.paymentItemDate}>
                  {formatPaymentDate(item.created_at)}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {item.txn_ref && (
                    <Text style={styles.paymentTxnRef} numberOfLines={1}>
                      {item.txn_ref}
                    </Text>
                  )}
                  {item.payment_screenshot && (
                    <TouchableOpacity
                      onPress={() => setSelectedScreenshot(item.payment_screenshot)}
                      style={styles.paymentScreenshotBtn}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="image-outline" size={13} color="#7C3AED" />
                      <Text style={styles.paymentScreenshotBtnText}>
                        {t('Proof') || 'Proof'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Button to open full Payment History Screen */}
      <TouchableOpacity
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingVertical: 11,
          marginTop: 10,
          backgroundColor: '#F5F3FF',
          borderRadius: 14,
          borderWidth: 1.2,
          borderColor: '#EDE9FE',
        }}
        onPress={handleOpenHistoryScreen}
        activeOpacity={0.7}
      >
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#6D28D9' }}>
          {t('View All Payments') || 'View All Payments'} ({paymentHistory.length})
        </Text>
        <Ionicons name="arrow-forward" size={14} color="#6D28D9" />
      </TouchableOpacity>
    </View>
  );
};

export default OwnerPaymentHistorySection;
