import React from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../OwnerPaymentsScreen.styles';

interface OwnerFinancialSummarySectionProps {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  navigation: any;
  fetchExpenses: () => void;
  triggerCoinAnimation: () => void;
  onPressPaymentHistory?: () => void;
  setFinanceRowLayout: (l: any) => void;
  setIncomeLayout: (l: any) => void;
  setExpensesLayout: (l: any) => void;
  setProfitLayout: (l: any) => void;
  profitPulseAnim: any;
  profitGlowOpacity: any;
  coinsAnim: any[];
  t: (key: string) => string;
}

export const OwnerFinancialSummarySection: React.FC<OwnerFinancialSummarySectionProps> = ({
  totalIncome,
  totalExpenses,
  netProfit,
  navigation,
  fetchExpenses,
  triggerCoinAnimation,
  onPressPaymentHistory,
  setFinanceRowLayout,
  setIncomeLayout,
  setExpensesLayout,
  setProfitLayout,
  profitPulseAnim,
  profitGlowOpacity,
  coinsAnim,
  t,
}) => {
  return (
    <View style={styles.financialSummaryCard}>
      {/* Header */}
      <View style={styles.financialCardHeader}>
        <TouchableOpacity
          onPress={triggerCoinAnimation}
          activeOpacity={0.7}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
        >
          <Text style={styles.financialCardTitle}>
            {t('Financial summary') || 'Financial Summary'}
          </Text>
          <View style={styles.sparkleBtn}>
            <Ionicons name="sparkles" size={16} color="#7C3AED" />
          </View>
        </TouchableOpacity>
      </View>

      {/* Income & Expenses 2-Column Row */}
      <View
        style={styles.financialRow}
        onLayout={(e) => setFinanceRowLayout(e.nativeEvent.layout)}
      >
        {/* Income Card */}
        <View
          style={[styles.financeColCard, { backgroundColor: '#EFF6FF', borderColor: '#DBEAFE' }]}
          onLayout={(e) => setIncomeLayout(e.nativeEvent.layout)}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={[styles.financeColLabel, { color: '#1E40AF' }]}>
              {t('Total Income') || 'Income'}
            </Text>
            <View style={[styles.financeColIconWrap, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="trending-up" size={16} color="#2563EB" />
            </View>
          </View>
          <Text style={[styles.financeColValue, { color: '#1E3A8A' }]}>
            ₹{(totalIncome || 0).toLocaleString()}
          </Text>
          <TouchableOpacity
            onPress={onPressPaymentHistory}
            activeOpacity={0.7}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
          >
            <Text style={[styles.financeColSubtext, { color: '#2563EB', fontWeight: '600' }]}>
              {t('Payment History') || 'Payment History'}
            </Text>
            <Ionicons name="chevron-forward" size={12} color="#2563EB" />
          </TouchableOpacity>
        </View>

        {/* Expenses Card */}
        <View
          style={[styles.financeColCard, { backgroundColor: '#FEF2F2', borderColor: '#FEE2E2' }]}
          onLayout={(e) => setExpensesLayout(e.nativeEvent.layout)}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={[styles.financeColLabel, { color: '#991B1B' }]}>
              {t('Total Expenses') || 'Expenses'}
            </Text>
            <View style={[styles.financeColIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="trending-down" size={16} color="#DC2626" />
            </View>
          </View>
          <Text style={[styles.financeColValue, { color: '#7F1D1D' }]}>
            ₹{(totalExpenses || 0).toLocaleString()}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('OwnerExpenseHistory')}
            activeOpacity={0.7}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
          >
            <Text style={[styles.financeColSubtext, { color: '#DC2626', fontWeight: '600' }]}>
              {t('View History') || 'View History'}
            </Text>
            <Ionicons name="chevron-forward" size={12} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Net Profit Banner with Pulse Animation */}
      <Animated.View
        collapsable={false}
        onLayout={(e) => setProfitLayout(e.nativeEvent.layout)}
        style={{ transform: [{ scale: profitPulseAnim }] }}
      >
        <LinearGradient
          colors={netProfit >= 0 ? ['#ECFDF5', '#D1FAE5'] : ['#FFF1F2', '#FFE4E6']}
          style={styles.netProfitBanner}
        >
          <View style={styles.netProfitContent}>
            <View>
              <Text style={[styles.netProfitLabel, { color: netProfit >= 0 ? '#065F46' : '#991B1B' }]}>
                {t('Net Profit') || 'Net Profit'}
              </Text>
              <Text style={[styles.netProfitValue, { color: netProfit >= 0 ? '#059669' : '#DC2626' }]}>
                ₹{Math.abs(netProfit || 0).toLocaleString()}
              </Text>
              <View style={styles.netProfitBadge}>
                <Ionicons
                  name={netProfit >= 0 ? 'arrow-up-circle' : 'arrow-down-circle'}
                  size={15}
                  color={netProfit >= 0 ? '#059669' : '#DC2626'}
                />
                <Text style={[styles.netProfitBadgeText, { color: netProfit >= 0 ? '#059669' : '#DC2626' }]}>
                  {netProfit >= 0 ? (t('Profitable') || 'Profitable') : (t('Net Loss') || 'Net Loss')}
                </Text>
              </View>
            </View>
            <View style={[styles.netProfitIconCircle, { backgroundColor: netProfit >= 0 ? '#A7F3D0' : '#FECDD3' }]}>
              <Ionicons
                name={netProfit >= 0 ? 'cash-outline' : 'trending-down-outline'}
                size={32}
                color={netProfit >= 0 ? '#059669' : '#DC2626'}
              />
            </View>
          </View>

          <Animated.View
            style={[styles.profitGlowOverlay, { opacity: profitGlowOpacity }]}
            pointerEvents="none"
          />
        </LinearGradient>
      </Animated.View>

      {/* Action Buttons: Add Expense, Expense History & Payment History */}
      <View style={styles.financialActionsRow}>
        <TouchableOpacity
          style={styles.primaryAddExpenseBtn}
          onPress={() => navigation.navigate('AddExpense', { onRefresh: fetchExpenses })}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle-outline" size={17} color="#FFFFFF" />
          <Text style={styles.primaryAddExpenseText}>
            {t('Add Expense') || 'Add Expense'}
          </Text>
        </TouchableOpacity>

        <View style={styles.financialActionsSecondaryRow}>
          <TouchableOpacity
            style={styles.secondaryExpenseHistoryBtn}
            onPress={() => navigation.navigate('OwnerExpenseHistory')}
            activeOpacity={0.8}
          >
            <Ionicons name="document-text-outline" size={15} color="#7C3AED" />
            <Text style={styles.secondaryExpenseHistoryText}>
              {t('Expense History') || 'Expense History'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryPaymentHistoryBtn}
            onPress={onPressPaymentHistory}
            activeOpacity={0.8}
          >
            <Ionicons name="time-outline" size={15} color="#1D4ED8" />
            <Text style={styles.secondaryPaymentHistoryText}>
              {t('Payment History') || 'Payment History'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Guided Financial Flow Coins Animation Layer */}
      <View style={styles.flowAnimationLayer} pointerEvents="none">
        {coinsAnim.map((coin, index) => (
          <Animated.View
            key={index}
            style={[
              styles.particleCoinContainer,
              {
                opacity: coin.opacity,
                transform: [
                  { translateX: coin.anim.x },
                  { translateY: coin.anim.y },
                  { scale: coin.scale },
                  {
                    rotate: coin.rot.interpolate({
                      inputRange: [0, 2],
                      outputRange: ['0deg', '720deg'],
                    }),
                  },
                  {
                    rotateY: coin.rot.interpolate({
                      inputRange: [0, 2],
                      outputRange: ['0deg', '1440deg'],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['#FFE082', '#FFB300', '#FF8F00']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.particleCoinGradient}
            >
              <View style={styles.particleCoinInner}>
                <Text style={styles.particleCoinText}>₹</Text>
              </View>
            </LinearGradient>
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

export default OwnerFinancialSummarySection;

