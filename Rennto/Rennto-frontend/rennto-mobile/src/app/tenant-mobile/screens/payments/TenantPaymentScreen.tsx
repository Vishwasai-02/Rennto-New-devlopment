import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../../../../utils/LanguageContext';
import styles from './TenantPaymentScreen.styles';
import { useTenantPayment } from './hooks/useTenantPayment';
import { TenantPaymentModals } from './components/TenantPaymentModals';
import { TenantPaymentUpiTab } from './components/TenantPaymentUpiTab';
import { TenantPaymentCashTab } from './components/TenantPaymentCashTab';
import { TenantPaymentMainCard } from './components/TenantPaymentMainCard';
import { TenantPaymentReminderCard } from './components/TenantPaymentReminderCard';

const PAYMENT_APP_ASSETS: Record<string, { uri: string }> = {
  'Google Pay': { uri: 'https://cdn-icons-png.flaticon.com/512/6124/6124998.png' },
  Paytm: { uri: 'https://cdn-icons-png.flaticon.com/512/825/825454.png' },
  PhonePe: { uri: 'https://download.logo.wine/logo/PhonePe/PhonePe-Logo.wine.png' },
  BHIM: {
    uri: 'https://cdn.iconscout.com/icon/free/png-256/free-bhim-logo-icon-download-in-svg-png-gif-file-formats--payment-app-indian-national-corporation-logos-icons-1747945.png',
  },
  PayPal: { uri: 'https://cdn-icons-png.flaticon.com/512/174/174861.png' },
  'Amazon Pay': { uri: 'https://cdn-icons-png.flaticon.com/512/5968/5968144.png' },
  'Apple Pay': { uri: 'https://img.icons8.com/ios-filled/512/apple-pay.png' },
  'WhatsApp Pay': { uri: 'https://cdn-icons-png.flaticon.com/512/733/733585.png' },
};

const upiProviders = [
  { name: 'Google Pay', bgColor: '#DBEAFE' },
  { name: 'Paytm', bgColor: '#E0F2FE' },
  { name: 'PhonePe', bgColor: '#F3E8FF' },
];

const additionalUPIApps = [
  { name: 'Apple Pay', bgColor: '#F1F5F9' },
  { name: 'BHIM', bgColor: '#FFF3E0' },
  { name: 'PayPal', bgColor: '#E3F2FD' },
  { name: 'Amazon Pay', bgColor: '#FFF8E1' },
  { name: 'WhatsApp Pay', bgColor: '#E8F5E9' },
];

export const TenantPaymentScreen = ({ navigation: navProp, route }: any) => {
  const navHook = useNavigation<any>();
  const navigation = navProp || navHook;
  const { t } = useLanguage();

  const {
    loading,
    paymentData,
    paymentReminder,
    qrModalVisible,
    setQrModalVisible,
    showMoreAppsModal,
    setShowMoreAppsModal,
    activeTab,
    setActiveTab,
    uploading,
    paymentProof,
    setPaymentProof,
    fileName,
    fileSize,
    showSuccessModal,
    refreshing,
    onRefresh,
    cashDescription,
    setCashDescription,
    screenshotDescription,
    setScreenshotDescription,
    customAmount,
    setCustomAmount,
    copying,
    reminderModalVisible,
    setReminderModalVisible,
    fadeAnim,
    slideAnim,
    getStatusColor,
    handleCashfreePay,
    handleVerifyCashfreeOrder,
    pendingOrderId,
    lastPaymentReceipt,
    handleCashPayment,
    copyToClipboard,
    pickImage,
    handleSendToOwner,
    getNextDueDate,
    handleAcknowledgeReminder,
    handleAcknowledgeSuccess,
    getPaymentAccessibility,
    paymentOption,
    setPaymentOption,
    advanceToken,
    isMoveIn,
  } = useTenantPayment(t, route?.params);

  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <FocusAwareStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in white screen theme (#FFFFFF) */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#FFFFFF',
            zIndex: 1000,
            borderBottomWidth: 1,
            borderBottomColor: '#F1F5F9',
          }}
        />
      )}

      <View style={[styles.container, { flex: 1 }]}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingTop: statusBarHeight + 10,
            paddingBottom: 10,
            backgroundColor: '#FFFFFF',
            borderBottomWidth: 1,
            borderBottomColor: '#F1F5F9',
            zIndex: 999,
          }}
        >
          <TouchableOpacity
            onPress={() =>
              navigation?.canGoBack?.() ? navigation.goBack() : navigation?.navigate('TenantHome')
            }
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#F1F5F9',
              justifyContent: 'center',
              alignItems: 'center',
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={20} color="#1E293B" />
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#1E293B' }}>
            {t('payments') || 'Payments & Rent'}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          scrollEventThrottle={16}
          onScroll={(e) => {
            const y = e.nativeEvent.contentOffset.y;
            if (y > 10 && !isScrolled) {
              setIsScrolled(true);
            } else if (y <= 10 && isScrolled) {
              setIsScrolled(false);
            }
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />
          }
        >
          {/* 1. Main Premium Gradient Card */}
          <TenantPaymentMainCard
            t={t}
            paymentData={paymentData}
            fadeAnim={fadeAnim}
            slideAnim={slideAnim}
            setQrModalVisible={setQrModalVisible}
            copyToClipboard={copyToClipboard}
            getNextDueDate={getNextDueDate}
            getStatusColor={getStatusColor}
          />

          {/* 1.5 Move-in Payment Option Switcher (Advance vs Full Payment) */}
          {isMoveIn && (
            <View style={styles.moveInSelectorCard}>
              <View style={styles.moveInHeader}>
                <Ionicons name="sparkles" size={16} color="#7C3AED" />
                <Text style={styles.moveInTitle}>{t('move_in_payment_option')}</Text>
              </View>
              <View style={styles.paymentTypeRow}>
                <TouchableOpacity
                  style={[
                    styles.paymentTypeBtn,
                    paymentOption === 'Advance' && styles.paymentTypeBtnActive,
                  ]}
                  onPress={() => setPaymentOption('Advance')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.paymentTypeText,
                      paymentOption === 'Advance' && styles.paymentTypeTextActive,
                    ]}
                  >
                    {`⚡ ${t('advance_token')}\n₹${advanceToken.toLocaleString('en-IN')}`}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.paymentTypeBtn,
                    paymentOption === 'Full' && styles.paymentTypeBtnActive,
                  ]}
                  onPress={() => setPaymentOption('Full')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.paymentTypeText,
                      paymentOption === 'Full' && styles.paymentTypeTextActive,
                    ]}
                  >
                    {`🏢 ${t('full_first_month')}\n₹${paymentData.rent.toLocaleString('en-IN')}`}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 2. Unified Owner Action & Reminder Card */}
          {paymentReminder && (
            <TenantPaymentReminderCard
              t={t}
              paymentReminder={paymentReminder}
              onPress={() => setReminderModalVisible(true)}
            />
          )}

          {/* 3. Tab Switcher */}
          {getPaymentAccessibility().enabled && (
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'upi' && styles.activeTab]}
                onPress={() => setActiveTab('upi')}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="shield-checkmark"
                  size={20}
                  color={activeTab === 'upi' ? '#4F46E5' : '#64748B'}
                />
                <Text style={[styles.tabText, activeTab === 'upi' && styles.activeTabText]}>
                  Cashfree Pay
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'cash' && styles.activeTab]}
                onPress={() => setActiveTab('cash')}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="cash-outline"
                  size={20}
                  color={activeTab === 'cash' ? '#22C55E' : '#64748B'}
                />
                <Text style={[styles.tabText, activeTab === 'cash' && styles.activeTabText]}>
                  {t('cash_payment') || 'Cash Payment'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 4. Main Content Area */}
          <View
            style={[
              styles.contentCard,
              !getPaymentAccessibility().enabled && styles.disabledContentCard,
            ]}
          >
            {!getPaymentAccessibility().enabled ? (
              <View style={styles.disabledState}>
                <Ionicons name="lock-closed" size={48} color="#94A3B8" />
                <Text style={styles.disabledTitle}>
                  {t('payment_locked') || 'Payment is Locked'}
                </Text>
                <Text style={styles.disabledSubtitle}>
                  {getPaymentAccessibility().subMessage}
                </Text>
              </View>
            ) : activeTab === 'upi' ? (
              <TenantPaymentUpiTab
                t={t}
                paymentData={paymentData}
                customAmount={customAmount}
                setCustomAmount={setCustomAmount}
                screenshotDescription={screenshotDescription}
                setScreenshotDescription={setScreenshotDescription}
                handleCashfreePay={handleCashfreePay}
                handleVerifyCashfreeOrder={handleVerifyCashfreeOrder}
                pendingOrderId={pendingOrderId}
                uploading={loading}
              />
            ) : (
              <TenantPaymentCashTab
                t={t}
                customAmount={customAmount}
                setCustomAmount={setCustomAmount}
                cashDescription={cashDescription}
                setCashDescription={setCashDescription}
                handleCashPayment={handleCashPayment}
                loading={loading}
              />
            )}
          </View>

          {/* 5. Footer Security Note */}
          <View style={styles.footerNote}>
            <View style={styles.securityItem}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#22C55E" />
              <Text style={styles.securityText}>
                {t('secure_payment_100') || '100% Secure Payment'}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.securityItem}>
              <Ionicons name="lock-closed-outline" size={16} color="#64748B" />
              <Text style={styles.securityText}>{t('data_safe') || 'Your data is safe with us'}</Text>
            </View>
          </View>
        </ScrollView>

        {/* Modals */}
        <TenantPaymentModals
          t={t}
          paymentData={paymentData}
          reminderModalVisible={reminderModalVisible}
          paymentReminder={paymentReminder}
          handleAcknowledgeReminder={handleAcknowledgeReminder}
          showSuccessModal={showSuccessModal}
          lastPaymentReceipt={lastPaymentReceipt}
          handleAcknowledgeSuccess={handleAcknowledgeSuccess}
        />
      </View>
    </View>
  );
};

export default TenantPaymentScreen;
