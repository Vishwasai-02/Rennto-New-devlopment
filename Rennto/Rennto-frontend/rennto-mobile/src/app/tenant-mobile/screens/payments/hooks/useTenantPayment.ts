import { useState, useCallback, useEffect } from 'react';
import { Animated, AppState } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { bookingApi } from '../../../../../services/api/bookingApi';
import { paymentApi } from '../../../../../services/api/paymentApi';
import { queryClient } from '../../../../../services/query/queryClient';
import { calculateDueDateFromCheckIn } from '../../stay/utils/stayDateUtils';
import {
  PaymentData,
  PaymentReminder,
  DEFAULT_PAYMENT_DATA,
  DEFAULT_REMINDER,
  buildInitialPaymentData,
  getStatusColor,
  launchUpiAppPayment,
  submitCashPayment,
  initiateCashfreePayment,
  verifyCashfreeOrderPayment,
  pickPaymentProofImage,
  submitPaymentProofToOwner,
  getPaymentAccessibilityStatus,
} from './tenantPaymentSubmit';

export type { PaymentData, PaymentReminder };
export {
  DEFAULT_PAYMENT_DATA,
  DEFAULT_REMINDER,
  buildInitialPaymentData,
  getStatusColor,
  launchUpiAppPayment,
  submitCashPayment,
  pickPaymentProofImage,
  submitPaymentProofToOwner,
  getPaymentAccessibilityStatus,
};

export function useTenantPayment(t: (key: string) => string, routeParams?: any) {
  const [loading, setLoading] = useState(false);

  const initialRent = Number(
    routeParams?.rent || routeParams?.monthlyRent || DEFAULT_PAYMENT_DATA.rent
  );
  const advanceToken = Math.min(2000, initialRent);
  const [paymentOption, setPaymentOption] = useState<'Advance' | 'Full'>(
    routeParams?.paymentType === 'Full' ? 'Full' : 'Advance'
  );

  const initialAmount = routeParams?.amount
    ? String(routeParams.amount)
    : routeParams?.paymentType === 'Full'
    ? String(initialRent)
    : String(advanceToken);

  const [paymentData, setPaymentData] = useState<PaymentData>(() =>
    buildInitialPaymentData(routeParams, initialRent, initialAmount)
  );
  const [paymentReminder, setPaymentReminder] = useState<PaymentReminder | null>(null);
  const [gatewayConfig, setGatewayConfig] = useState<{ gateway: string; environment: string }>({
    gateway: 'CASHFREE',
    environment: 'sandbox',
  });
  const [pendingOrderId, setPendingOrderId] = useState<string>('');
  const [lastPaymentReceipt, setLastPaymentReceipt] = useState<any>(null);
  const [activeRequestId, setActiveRequestId] = useState<string>(routeParams?.requestId || '');
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [showMoreAppsModal, setShowMoreAppsModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'upi' | 'cash'>('upi');
  const [uploading, setUploading] = useState(false);
  const [paymentProof, setPaymentProof] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cashDescription, setCashDescription] = useState('');
  const [screenshotDescription, setScreenshotDescription] = useState('');
  const [customAmount, setCustomAmount] = useState(initialAmount);
  const [copying, setCopying] = useState(false);
  const [reminderModalVisible, setReminderModalVisible] = useState(false);

  const handleSelectPaymentOption = (opt: 'Advance' | 'Full') => {
    setPaymentOption(opt);
    const newAmt = opt === 'Advance' ? String(advanceToken) : String(initialRent);
    setCustomAmount(newAmt);
  };

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(30));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  // Fetch Cashfree gateway config & live active stay data
  useEffect(() => {
    paymentApi
      .getConfig()
      .then((res: any) => {
        const cfg = res?.data?.data || res?.data;
        if (cfg) {
          setGatewayConfig({
            gateway: cfg.gateway || 'CASHFREE',
            environment: cfg.environment || 'sandbox',
          });
        }
      })
      .catch(() => {});

    if (!routeParams?.requestId && !routeParams?.propertyName) {
      bookingApi
        .getMyStay()
        .then((res: any) => {
          const stay = res?.data?.data?.stay || res?.data?.stay;
          if (stay && stay.propertyName) {
            const rent = parseFloat(stay.monthlyRent || '0') || 0;
            const remaining = parseFloat(stay.remainingAmount || '0');
            const isPaid = stay.paymentStatus === 'Fully Paid';
            const checkInStr = stay.checkInDate || 'Immediate';
            const { dueDateFormatted } = calculateDueDateFromCheckIn(checkInStr, isPaid);
            if (stay.joiningRequestId || stay.id) {
              setActiveRequestId(String(stay.joiningRequestId || stay.id));
            }
            setPaymentData((prev) => ({
              ...prev,
              propertyName: stay.propertyName,
              ownerName: stay.wardenName || stay.ownerName || prev.ownerName,
              ownerPhone: stay.wardenPhone || stay.ownerMobile || prev.ownerPhone,
              rent,
              remaining_balance: remaining,
              status: isPaid ? 'Paid' : remaining > 0 ? 'Due Soon' : 'Paid',
              dueDate: dueDateFormatted,
              checkIn: checkInStr,
            }));
            const payable = remaining > 0 ? remaining : rent;
            if (payable > 0) {
              setCustomAmount(String(payable));
            }
            if (isPaid) {
              setPaymentReminder(null);
            }
          }
        })
        .catch(() => {});
    }
  }, [routeParams]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 800);
  }, []);

  const handleUPIPayment = (app: string) =>
    launchUpiAppPayment({ app, paymentData, customAmount, t });

  const applyVerifiedReceipt = useCallback((receipt?: any) => {
    setPendingOrderId('');
    setScreenshotDescription('');
    if (receipt) {
      setLastPaymentReceipt(receipt);
      const pd = receipt.paymentDetails || {};
      const remaining = Number(pd.remainingBalance ?? receipt.remainingBalance ?? 0);
      setPaymentData((prev) => ({
        ...prev,
        status: remaining > 0 ? 'Due Soon' : 'Paid',
        remaining_balance: remaining,
        dueDate: pd.nextDueDate || prev.dueDate,
      }));
    }
    queryClient.invalidateQueries({ queryKey: ['owner-payments'] });
    queryClient.invalidateQueries({ queryKey: ['tenant-payments'] });
    queryClient.invalidateQueries({ queryKey: ['tenant-stay'] });
    setShowSuccessModal(true);
  }, []);

  const handleCashfreePay = () =>
    initiateCashfreePayment({
      paymentData,
      customAmount,
      paymentOption,
      requestId: activeRequestId || routeParams?.requestId,
      description: screenshotDescription,
      t,
      setLoading,
      onOrderPending: (orderId) => setPendingOrderId(orderId),
      onSuccess: applyVerifiedReceipt,
    });

  const handleVerifyCashfreeOrder = useCallback(() =>
    verifyCashfreeOrderPayment({
      orderId: pendingOrderId,
      t,
      setLoading,
      onSuccess: applyVerifiedReceipt,
    }), [pendingOrderId, t, applyVerifiedReceipt]);

  useEffect(() => {
    if (!pendingOrderId) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        verifyCashfreeOrderPayment({
          orderId: pendingOrderId,
          t,
          setLoading,
          onSuccess: applyVerifiedReceipt,
        });
      }
    });
    return () => sub.remove();
  }, [pendingOrderId, t, applyVerifiedReceipt]);

  const handleCashPayment = () =>
    submitCashPayment({
      cashDescription,
      paymentData,
      customAmount,
      paymentOption,
      requestId: activeRequestId || routeParams?.requestId,
      t,
      setLoading,
      onSuccess: () => {
        setCashDescription('');
        setShowSuccessModal(true);
      },
    });

  const copyToClipboard = async (text?: string) => {
    if (!text) return;
    await Clipboard.setStringAsync(text);
    setCopying(true);
    setTimeout(() => setCopying(false), 2000);
  };

  const pickImage = () =>
    pickPaymentProofImage({
      t,
      onPicked: (uri, name, size) => {
        setPaymentProof(uri);
        setFileName(name);
        setFileSize(size);
      },
    });

  const handleSendToOwner = () =>
    submitPaymentProofToOwner({
      paymentProof,
      paymentData,
      customAmount,
      paymentOption,
      requestId: routeParams?.requestId,
      t,
      setUploading,
      onSuccess: () => {
        setPaymentProof(null);
        setScreenshotDescription('');
        setShowSuccessModal(true);
      },
    });

  const getNextDueDate = () => {
    const rawCheckIn = paymentData?.checkIn || paymentData?.dueDate;
    if (!rawCheckIn) return t('no_due_date') || 'No Due Date';
    const isPaid = paymentData?.status === 'Paid';
    const computed = calculateDueDateFromCheckIn(rawCheckIn, isPaid);
    return computed.dueDateFormatted;
  };

  const handleAcknowledgeReminder = () => {
    setReminderModalVisible(false);
    setPaymentReminder(null);
  };

  const handleAcknowledgeSuccess = () => {
    setShowSuccessModal(false);
    setPaymentData((prev) => ({
      ...prev,
      status: 'Paid',
      remaining_balance: 0,
    }));
  };

  const getPaymentAccessibility = () =>
    getPaymentAccessibilityStatus(paymentData, getNextDueDate, t);

  return {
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
    handleUPIPayment,
    handleCashfreePay,
    handleVerifyCashfreeOrder,
    pendingOrderId,
    lastPaymentReceipt,
    gatewayConfig,
    handleCashPayment,
    copyToClipboard,
    pickImage,
    handleSendToOwner,
    getNextDueDate,
    handleAcknowledgeReminder,
    handleAcknowledgeSuccess,
    getPaymentAccessibility,
    paymentOption,
    setPaymentOption: handleSelectPaymentOption,
    advanceToken,
    isMoveIn: Boolean(routeParams?.isMoveIn),
  };
}
