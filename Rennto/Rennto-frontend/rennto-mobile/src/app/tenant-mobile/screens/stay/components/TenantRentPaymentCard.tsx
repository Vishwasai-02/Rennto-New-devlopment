import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../TenantStayScreen.styles';

export interface TenantRentPaymentCardProps {
  payment: {
    monthlyRent: number;
    dueDays: string;
    dueDate: string;
    baseRent: number;
    maintenance: number;
    isFullyPaid?: boolean;
    remainingBalance?: number;
    paidAmount?: number;
    paymentStatus?: string;
  };
  t: (key: string, params?: Record<string, string | number>) => string;
  onPayRentNow: () => void;
  onViewHistory: () => void;
}

export const TenantRentPaymentCard: React.FC<TenantRentPaymentCardProps> = ({
  payment,
  t,
  onPayRentNow,
  onViewHistory,
}) => {
  if (!payment || payment.monthlyRent <= 0) return null;

  const isSettled = Boolean(
    payment.isFullyPaid ||
      (payment.remainingBalance !== undefined &&
        payment.remainingBalance <= 0 &&
        (payment.paidAmount || 0) > 0) ||
      payment.dueDays === 'Paid for current cycle' ||
      payment.dueDays === 'Paid'
  );

  const hasPartialAdvance = Boolean(
    !isSettled && payment.paidAmount && payment.paidAmount > 0
  );

  const remainingToPay =
    payment.remainingBalance !== undefined && payment.remainingBalance > 0
      ? payment.remainingBalance
      : !isSettled
      ? payment.monthlyRent
      : 0;

  return (
    <>
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>
          {t('rent_payment_option') || 'Rent & Payment Option'}
        </Text>
        <Text style={s.sectionBadge}>
          {isSettled
            ? `✅ ${t('current_cycle_settled')}`
            : hasPartialAdvance
            ? `⏳ ${t('balance_pending')}`
            : `⚠️ ${t('payment_incomplete')}`}
        </Text>
      </View>

      <View style={s.paymentCard}>
        {/* Warning Banner if payment is not completed yet */}
        {!isSettled && (
          <View
            style={{
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              borderRadius: 14,
              padding: 13,
              marginBottom: 14,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginBottom: 4,
              }}
            >
              <Ionicons name="alert-circle" size={17} color="#DC2626" />
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#DC2626' }}>
                {hasPartialAdvance
                  ? t('move_in_payment_incomplete')
                  : t('move_in_payment_pending')}
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: '#991B1B', lineHeight: 18 }}>
              {hasPartialAdvance
                ? t('move_in_partial_warning_desc', {
                    paidAmount: (payment.paidAmount ?? 0).toLocaleString('en-IN'),
                    remainingAmount: remainingToPay.toLocaleString('en-IN'),
                    dueDate: payment.dueDate || '',
                  })
                : t('move_in_pending_warning_desc', {
                    amount: payment.monthlyRent.toLocaleString('en-IN'),
                    dueDate: payment.dueDate || '',
                  })}
            </Text>
          </View>
        )}

        <View style={s.paymentHeaderRow}>
          <View style={s.rentCol}>
            <Text style={s.rentLabel}>
              {t('current_monthly_rent') || t('monthly_rent') || 'Current Monthly Rent'}
            </Text>
            <Text style={s.rentAmount}>
              ₹{payment.monthlyRent.toLocaleString('en-IN')}{' '}
              <Text style={s.rentPeriod}>{t('per_month') || '/ month'}</Text>
            </Text>
          </View>
          <View
            style={[
              s.dueBadge,
              isSettled
                ? { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' }
                : { backgroundColor: '#FEE2E2', borderColor: '#FECACA' },
            ]}
          >
            <Text
              style={[
                s.dueBadgeText,
                isSettled
                  ? { color: '#15803D', fontWeight: '800' }
                  : { color: '#DC2626', fontWeight: '800' },
              ]}
            >
              {isSettled
                ? `✅ ${t('paid')}`
                : hasPartialAdvance
                ? `⏳ ₹${remainingToPay.toLocaleString('en-IN')} ${t('pending')}`
                : `⚠️ ${t('payment_pending')}`}
            </Text>
          </View>
        </View>

        <View style={s.breakdownRow}>
          <View style={s.breakdownCol}>
            <Text style={s.breakdownLabel}>
              {isSettled ? t('next_due_date') : t('payment_due_date')}
            </Text>
            <Text
              style={[
                s.breakdownValue,
                !isSettled && { color: '#DC2626', fontWeight: '800' },
              ]}
            >
              {payment.dueDate}
            </Text>
          </View>
          <View style={s.breakdownCol}>
            <Text style={s.breakdownLabel}>{t('base_rent') || 'Base Rent'}</Text>
            <Text style={s.breakdownValue}>
              ₹{payment.baseRent.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={s.breakdownCol}>
            <Text style={s.breakdownLabel}>
              {hasPartialAdvance ? t('token_paid') : t('maintenance')}
            </Text>
            <Text
              style={[
                s.breakdownValue,
                hasPartialAdvance && { color: '#059669', fontWeight: '700' },
              ]}
            >
              {hasPartialAdvance
                ? `₹${payment.paidAmount?.toLocaleString('en-IN')} ✅`
                : `₹${payment.maintenance.toLocaleString('en-IN')}`}
            </Text>
          </View>
        </View>

        {isSettled ? (
          <View
            style={[
              s.payNowButton,
              {
                backgroundColor: '#F0FDF4',
                borderWidth: 1.5,
                borderColor: '#86EFAC',
                shadowOpacity: 0,
                elevation: 0,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={19} color="#16A34A" />
            <Text style={[s.payNowButtonText, { color: '#15803D', fontWeight: '800' }]}>
              {t('rent_settled') || 'Current Month Rent Paid In Full ✅'}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[s.payNowButton, { backgroundColor: '#7C3AED' }]}
            onPress={onPayRentNow}
            activeOpacity={0.88}
          >
            <Ionicons name="wallet-outline" size={18} color="#FFFFFF" />
            <Text style={s.payNowButtonText}>
              {hasPartialAdvance
                ? `${t('pay_remaining_balance')} • ₹${remainingToPay.toLocaleString('en-IN')}`
                : `${t('complete_move_in_payment')} • ₹${remainingToPay.toLocaleString('en-IN')}`}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={s.historyToggle}
          onPress={onViewHistory}
          activeOpacity={0.75}
        >
          <Ionicons name="receipt-outline" size={15} color="#6D28D9" />
          <Text style={s.historyToggleText}>
            {t('view_past_receipts') || 'View Past Receipts & Payment History'} →
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
};
