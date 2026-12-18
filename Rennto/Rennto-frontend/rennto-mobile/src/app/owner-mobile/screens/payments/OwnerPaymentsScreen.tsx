import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  Animated,
  RefreshControl,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { useLanguage } from '../../../../utils/LanguageContext';
import { styles, COLORS } from './OwnerPaymentsScreen.styles';
import { useOwnerPayments } from './hooks/useOwnerPayments';
import { OwnerRemainingBalanceModals } from './components/OwnerRemainingBalanceModals';
import { OwnerReminderModals } from './components/OwnerReminderModals';
import { OwnerVerificationModals } from './components/OwnerVerificationModals';
import { OwnerPaymentsHeader } from './components/OwnerPaymentsHeader';
import { OwnerPaymentsSummaryCards } from './components/OwnerPaymentsSummaryCards';
import { OwnerTenantPaymentsSection } from './components/OwnerTenantPaymentsSection';
import { OwnerMonthPickerModal } from './components/OwnerMonthPickerModal';
import { OwnerFinancialSummarySection } from './components/OwnerFinancialSummarySection';
import { useFinanceAnimation } from '../account/hooks/useFinanceAnimation';

export const OwnerPaymentsScreen = ({ navigation: navProp }: any) => {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const navHook = useNavigation<any>();
  const navigation = navProp || navHook;
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const { t } = useLanguage();
  const {
    refreshing,
    onRefresh,
    stats,
    paymentHistory = [],
    totalIncome,
    totalExpenses,
    netProfit,
    fetchExpenses,
    fetchPayments,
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
    verificationQueue,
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
  } = useOwnerPayments();

  const {
    setFinanceRowLayout,
    setIncomeLayout,
    setExpensesLayout,
    setProfitLayout,
    profitPulseAnim,
    profitGlowOpacity,
    coinsAnim,
    triggerCoinAnimation,
    stopAnimation,
  } = useFinanceAnimation();

  // Track previous income & expenses so any incoming rent payment or expense transaction triggers the animation
  const prevTotalsRef = useRef<{ income: number; expenses: number } | null>(null);

  useEffect(() => {
    const curIncome = Number(totalIncome) || 0;
    const curExpenses = Number(totalExpenses) || 0;
    if (prevTotalsRef.current === null) {
      prevTotalsRef.current = { income: curIncome, expenses: curExpenses };
      return;
    }
    if (
      prevTotalsRef.current.income !== curIncome ||
      prevTotalsRef.current.expenses !== curExpenses
    ) {
      prevTotalsRef.current = { income: curIncome, expenses: curExpenses };
      triggerCoinAnimation();
    }
  }, [totalIncome, totalExpenses, triggerCoinAnimation]);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        triggerCoinAnimation();
      }, 180);
      fetchExpenses();
      fetchPayments(true);
      return () => {
        clearTimeout(timer);
        stopAnimation();
      };
    }, [triggerCoinAnimation, stopAnimation])
  );

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="light-content" translucent backgroundColor="#6C2BD9" />

      {/* Top overscroll backdrop so pulling down keeps seamless purple (#6C2BD9) */}
      <View
        style={{
          position: 'absolute',
          top: -1000,
          left: 0,
          right: 0,
          height: 1000,
          backgroundColor: '#6C2BD9',
          zIndex: -1,
        }}
      />

      {/* Fixed Status Bar Background matching purple (#6C2BD9) so scrolling up never changes status bar color */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: statusBarHeight,
          backgroundColor: '#6C2BD9',
          zIndex: 1000,
        }}
        pointerEvents="none"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6C2BD9']}
            tintColor="#6C2BD9"
            progressViewOffset={statusBarHeight}
          />
        }
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Header */}
          <OwnerPaymentsHeader
            selectedMonth={selectedMonth}
            selectedDate={selectedDate}
            filterByDate={filterByDate}
            onClearDateFilter={handleClearDateFilter}
            handleMonthChange={handleMonthChange}
            onOpenMonthPicker={() => setShowMonthPicker(true)}
            t={t}
          />

          <View style={styles.bodyContainer}>
            {/* Financial Summary Section */}
            <OwnerFinancialSummarySection
              totalIncome={totalIncome}
              totalExpenses={totalExpenses}
              netProfit={netProfit}
              navigation={navigation}
              fetchExpenses={fetchExpenses}
              triggerCoinAnimation={triggerCoinAnimation}
              onPressPaymentHistory={() => navigation.navigate('OwnerPaymentHistory', { phone: phoneNumber })}
              setFinanceRowLayout={setFinanceRowLayout}
              setIncomeLayout={setIncomeLayout}
              setExpensesLayout={setExpensesLayout}
              setProfitLayout={setProfitLayout}
              profitPulseAnim={profitPulseAnim}
              profitGlowOpacity={profitGlowOpacity}
              coinsAnim={coinsAnim}
              t={t}
            />

            {/* Action Required Alert & Summary Cards */}
            <OwnerPaymentsSummaryCards
              verificationQueue={verificationQueue}
              setSelectedProof={setSelectedProof}
              setShowVerifyModal={setShowVerifyModal}
              filterTab={filterTab}
              setFilterTab={setFilterTab}
              stats={stats}
              t={t}
            />

            {/* 3 Tenant Payments & Reminder */}
            <OwnerTenantPaymentsSection
              filteredTenants={filteredTenants}
              filterTab={filterTab}
              handleMarkAsCashPaid={handleMarkAsCashPaid}
              handleFullCashPaid={handleFullCashPaid}
              setSelectedTenant={setSelectedTenant}
              setShowMessageModal={setShowMessageModal}
              setSelectedScreenshot={setSelectedScreenshot}
              setShowPendingModal={setShowPendingModal}
              t={t}
            />
          </View>
        </Animated.View>
      </ScrollView>

      {/* Reminder Modals */}
      <OwnerReminderModals
        showPendingModal={showPendingModal}
        setShowPendingModal={setShowPendingModal}
        dueTenants={dueTenants}
        handleSendReminder={handleSendReminder}
        handleSendReminderToAll={handleSendReminderToAll}
        showMessageModal={showMessageModal}
        setShowMessageModal={setShowMessageModal}
        selectedTenant={selectedTenant}
        customMessage={customMessage}
        setCustomMessage={setCustomMessage}
        handleSendMessage={handleSendMessage}
        t={t}
      />

      {/* Verification Modals */}
      <OwnerVerificationModals
        showVerifyModal={showVerifyModal}
        setShowVerifyModal={setShowVerifyModal}
        verificationQueue={verificationQueue}
        setSelectedProof={setSelectedProof}
        setPartialPaymentData={setPartialPaymentData}
        setShowPartialPaymentModal={setShowPartialPaymentModal}
        setSelectedScreenshot={setSelectedScreenshot}
        handleRejectPayment={handleRejectPayment}
        handleVerifyPayment={handleVerifyPayment}
        showRejectModal={showRejectModal}
        setShowRejectModal={setShowRejectModal}
        rejectionReason={rejectionReason}
        setRejectionReason={setRejectionReason}
        submitRejectPayment={submitRejectPayment}
        selectedScreenshot={selectedScreenshot}
        t={t}
      />

      {/* Remaining Balance Modals */}
      <OwnerRemainingBalanceModals
        showPartialPaymentModal={showPartialPaymentModal}
        setShowPartialPaymentModal={setShowPartialPaymentModal}
        selectedProof={selectedProof}
        partialPaymentData={partialPaymentData}
        setPartialPaymentData={setPartialPaymentData}
        isEditMode={isEditMode}
        setIsEditMode={setIsEditMode}
        handleSetReminder={handleSetReminder}
        showCashPartialModal={showCashPartialModal}
        setShowCashPartialModal={setShowCashPartialModal}
        selectedTenant={selectedTenant}
        cashPartialData={cashPartialData}
        setCashPartialData={setCashPartialData}
        handleConfirmCashPartial={handleConfirmCashPartial}
        t={t}
      />

      {/* Month & Year Calendar Picker Modal */}
      <OwnerMonthPickerModal
        visible={showMonthPicker}
        onClose={() => setShowMonthPicker(false)}
        selectedMonth={selectedMonth}
        selectedDate={selectedDate}
        filterByDate={filterByDate}
        onSelectDate={handleSelectDate}
        onSelectMonth={handleSelectMonth}
        onClearDateFilter={handleClearDateFilter}
        t={t}
      />
    </View>
  );
};

export default OwnerPaymentsScreen;
