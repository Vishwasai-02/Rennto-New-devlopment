import React from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import styles from '../TenantPaymentScreen.styles';
import { PaymentData } from '../hooks/useTenantPayment';

interface TenantPaymentMainCardProps {
  t: (k: string) => string;
  paymentData: PaymentData;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  setQrModalVisible: (v: boolean) => void;
  copyToClipboard: (text: string) => void;
  getNextDueDate: () => string;
  getStatusColor: (status?: string) => string;
}

export const TenantPaymentMainCard: React.FC<TenantPaymentMainCardProps> = ({
  t,
  paymentData,
  fadeAnim,
  slideAnim,
  setQrModalVisible,
  copyToClipboard,
  getNextDueDate,
  getStatusColor,
}) => {
  return (
    <Animated.View
      style={[
        styles.mainCardContainer,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <LinearGradient
        colors={['#5F259F', '#7C3AED', '#8B5CF6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.mainCard}
      >
        <View style={styles.cardHeader}>
          <View style={styles.propertyBadge}>
            <Ionicons name="business" size={14} color="#FFF" />
            <Text style={styles.propertyBadgeText}>
              {paymentData?.propertyName || t('property') || 'Property'}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: 'rgba(255,255,255,0.16)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 12,
              }}
            >
              <Ionicons name="shield-checkmark" size={14} color="#4ADE80" />
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>Cashfree</Text>
            </View>
          </View>
        </View>

        <View style={styles.tenantSection}>
          <View style={styles.ownerContactRow}>
            <Text style={styles.ownerText}>
              {t('owner')}: {paymentData?.ownerName || t('property_owner')}
            </Text>
            {paymentData?.ownerPhone && (
              <TouchableOpacity
                style={styles.copyPhoneBtn}
                onPress={() => copyToClipboard(paymentData.ownerPhone)}
                activeOpacity={0.7}
              >
                <Ionicons name="call" size={14} color="rgba(255, 255, 255, 0.9)" />
                <Text style={styles.copyPhoneText}>{paymentData.ownerPhone}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.rentSection}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
            }}
          >
            <View>
              <Text style={styles.rentLabel}>{t('monthly_rent') || 'Monthly Rent'}</Text>
              <View style={styles.amountContainer}>
                <Text style={styles.currency}>₹</Text>
                <Text style={styles.amount}>{paymentData?.rent?.toLocaleString() || '0'}</Text>
              </View>
            </View>

            {paymentData?.remaining_balance > 0 && (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.rentLabel, { color: '#FEE2E2' }]}>
                  {t('remaining_balance') || 'Remaining Balance'}
                </Text>
                <View style={styles.amountContainer}>
                  <Text style={[styles.currency, { color: '#EF4444' }]}>₹</Text>
                  <Text style={[styles.amount, { color: '#EF4444', fontSize: 28 }]}>
                    {paymentData.remaining_balance.toLocaleString()}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.footerItem}>
            <Text style={styles.footerLabel}>{t('due_date') || 'Due Date'}</Text>
            <Text style={styles.footerValue}>{getNextDueDate()}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(paymentData?.status) },
            ]}
          >
            <Text style={styles.statusText}>
              {(() => {
                const raw = String(paymentData?.status || 'Pending').trim().toLowerCase();
                if (raw === 'paid' || raw === 'fully paid' || raw === 'settled') return t('paid');
                if (raw === 'due soon') return t('due_soon');
                if (raw === 'partial' || raw === 'partially paid' || raw === 'advance paid') return t('partial_paid');
                if (raw === 'overdue') return t('overdue');
                if (raw === 'verifying' || raw === 'under review') return t('verifying');
                if (raw === 'rejected') return t('rejected');
                return t('pending');
              })()}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

