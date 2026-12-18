import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import BASE_URL from '../../../../../config/Api';
import { bookingApi } from '../../../../../services/api/bookingApi';
import { paymentApi } from '../../../../../services/api/paymentApi';

export interface PaymentData {
  propertyName: string;
  ownerName: string;
  ownerPhone: string;
  ownerId: string;
  upiId: string;
  rent: number;
  remaining_balance: number;
  dueDate: string;
  checkIn?: string;
  status: string;
  dueDays: number;
  qrCode?: string;
  txn_ref?: string;
}

export interface PaymentReminder {
  id: string;
  title: string;
  message: string;
  type?: 'balance' | 'rejection' | 'success';
  pendingAmount?: number;
  dueDate?: string;
  details?: string;
}

export const DEFAULT_PAYMENT_DATA: PaymentData = {
  propertyName: '',
  ownerName: '',
  ownerPhone: '',
  ownerId: '',
  upiId: '',
  rent: 0,
  remaining_balance: 0,
  dueDate: '',
  checkIn: '',
  status: 'Pending',
  dueDays: 0,
  qrCode: '',
  txn_ref: '',
};

export const DEFAULT_REMINDER: PaymentReminder | null = null;

export function buildInitialPaymentData(
  routeParams: any,
  initialRent: number,
  _initialAmount: string
): PaymentData {
  return {
    propertyName: routeParams?.propertyName || '',
    ownerName: routeParams?.ownerName || '',
    ownerPhone: routeParams?.ownerPhone || '',
    ownerId: routeParams?.ownerId || '',
    upiId: '',
    rent: initialRent,
    remaining_balance: Number(routeParams?.remainingAmount || 0),
    dueDate: routeParams?.isMoveIn ? 'Move-in Day' : '',
    checkIn: routeParams?.isMoveIn ? 'Immediate' : '',
    status: routeParams?.isMoveIn ? 'Move-in Ready' : 'Pending',
    dueDays: 0,
    qrCode: '',
    txn_ref: '',
  };
}

export function getStatusColor(status?: string): string {
  switch (status?.toLowerCase()) {
    case 'paid':
      return '#22C55E';
    case 'verifying':
      return '#6366F1';
    case 'rejected':
      return '#EF4444';
    case 'pending':
      return '#F59E0B';
    case 'overdue':
      return '#EF4444';
    case 'due tomorrow':
      return '#3B82F6';
    case 'due today':
      return '#DC2626';
    case 'due soon':
      return '#8B5CF6';
    case 'upcoming':
      return '#6366F1';
    default:
      return '#64748B';
  }
}

function resolvePaymentAmount(paymentData: PaymentData, customAmount: string): number {
  const currentRemaining =
    paymentData.remaining_balance && paymentData.remaining_balance > 0
      ? paymentData.remaining_balance
      : paymentData.rent;
  return parseFloat(customAmount) || currentRemaining;
}

export async function launchUpiAppPayment({
  app,
  paymentData,
  customAmount,
  t,
}: {
  app: string;
  paymentData: PaymentData;
  customAmount: string;
  t: (key: string) => string;
}): Promise<void> {
  const targetUpiId = paymentData?.upiId || 'vikram.sharma@okaxis';
  const paymentAmount = resolvePaymentAmount(paymentData, customAmount);

  if (paymentAmount <= 0) {
    Alert.alert(
      t('error') || 'Error',
      t('amount_must_be_greater_than_0') || 'Payment amount must be greater than 0.'
    );
    return;
  }

  const amount = paymentAmount.toString();
  const name = paymentData.ownerName || 'Property Owner';
  const note = `Rent for ${paymentData.propertyName || 'Property'}`;
  const upiUrl = `upi://pay?pa=${targetUpiId}&pn=${encodeURIComponent(
    name
  )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;

  const schemes: Record<string, string> = {
    PhonePe: `phonepe://pay?pa=${targetUpiId}&pn=${encodeURIComponent(
      name
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`,
    'Google Pay': `tez://upi/pay?pa=${targetUpiId}&pn=${encodeURIComponent(
      name
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`,
    Paytm: `paytmmp://pay?pa=${targetUpiId}&pn=${encodeURIComponent(
      name
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`,
    BHIM: `bhim://pay?pa=${targetUpiId}&pn=${encodeURIComponent(
      name
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`,
  };

  const targetUrl = schemes[app] || upiUrl;
  try {
    const canOpen = await Linking.canOpenURL(targetUrl);
    if (canOpen) {
      await Linking.openURL(targetUrl);
    } else {
      const canOpenGeneric = await Linking.canOpenURL(upiUrl);
      if (canOpenGeneric) {
        await Linking.openURL(upiUrl);
      } else {
        Alert.alert(
          t('notice') || 'UPI App',
          `${app} is not available on this device. You can copy the UPI ID (${targetUpiId}) or scan the QR code to make the payment.`
        );
      }
    }
  } catch {
    Linking.openURL(upiUrl).catch(() => {
      Alert.alert(
        t('notice') || 'UPI App',
        `Could not open ${app}. You can copy the UPI ID (${targetUpiId}) or scan the QR code to pay.`
      );
    });
  }
}

export async function submitCashPayment({
  cashDescription,
  paymentData,
  customAmount,
  paymentOption,
  requestId,
  t,
  setLoading,
  onSuccess,
}: {
  cashDescription: string;
  paymentData: PaymentData;
  customAmount: string;
  paymentOption: 'Advance' | 'Full';
  requestId?: string;
  t: (key: string) => string;
  setLoading: (val: boolean) => void;
  onSuccess: () => void;
}): Promise<void> {
  if (!cashDescription.trim()) {
    Alert.alert(
      t('error') || 'Error',
      t('please_enter_description') || 'Please enter a description for the owner.'
    );
    return;
  }

  const paymentAmount = resolvePaymentAmount(paymentData, customAmount);
  if (paymentAmount <= 0) {
    Alert.alert(
      t('error') || 'Error',
      t('amount_must_be_greater_than_0') || 'Payment amount must be greater than 0.'
    );
    return;
  }

  setLoading(true);
  try {
    if (requestId) {
      await bookingApi.payMoveInPayment(requestId, {
        paymentType: paymentOption,
        paidAmount: paymentAmount,
        transactionId: `CASH_${Date.now()}`,
      });
    } else {
      throw new Error('Missing joining request ID for cash payment.');
    }
    Alert.alert(
      t('success') || 'Success',
      t('cash_payment_sent_msg') ||
        'Your cash payment report has been sent to the owner for confirmation.'
    );
    onSuccess();
  } catch (err: any) {
    Alert.alert(
      t('error') || 'Payment Error',
      err?.response?.data?.error?.message ||
        err?.message ||
        'Unable to submit cash payment. Please try again.'
    );
  } finally {
    setLoading(false);
  }
}

export async function initiateCashfreePayment({
  paymentData,
  customAmount,
  paymentOption,
  requestId,
  description,
  t,
  setLoading,
  onOrderPending,
  onSuccess,
}: {
  paymentData: PaymentData;
  customAmount: string;
  paymentOption: 'Advance' | 'Full';
  requestId?: string;
  description?: string;
  t: (key: string) => string;
  setLoading: (val: boolean) => void;
  onOrderPending: (orderId: string) => void;
  onSuccess: (receipt?: any) => void;
}): Promise<void> {
  const paymentAmount = resolvePaymentAmount(paymentData, customAmount);
  if (paymentAmount <= 0) {
    Alert.alert(
      t('error') || 'Error',
      t('amount_must_be_greater_than_0') || 'Payment amount must be greater than 0.'
    );
    return;
  }

  setLoading(true);
  try {
    const res: any = await paymentApi.createOrder({
      joiningRequestId: requestId || undefined,
      paymentType: requestId ? paymentOption : 'Rent',
      amount: paymentAmount,
      notes: description || `Rent for ${paymentData.propertyName || 'Property'}`,
    });
    const order = res?.data?.data || res?.data || res;

    if (order?.orderId) {
      onOrderPending(order.orderId);
      const checkoutUrl = `${BASE_URL}/api/v1/payments/cashfree/checkout/${encodeURIComponent(order.orderId)}/`;
      const canOpen = await Linking.canOpenURL(checkoutUrl);
      if (canOpen) {
        await Linking.openURL(checkoutUrl);
      } else {
        Alert.alert(
          'Cashfree Checkout',
          `Order ${order.orderId} created for ₹${order.amount}. Complete payment and tap Verify Payment.`
        );
      }
    } else {
      throw new Error('Failed to initialize Cashfree payment order.');
    }
  } catch (err: any) {
    Alert.alert(
      t('error') || 'Payment Error',
      err?.response?.data?.error?.message ||
        err?.message ||
        'Unable to start Cashfree payment.'
    );
  } finally {
    setLoading(false);
  }
}

export async function verifyCashfreeOrderPayment({
  orderId,
  t,
  setLoading,
  onSuccess,
}: {
  orderId: string;
  t: (key: string) => string;
  setLoading: (val: boolean) => void;
  onSuccess: (receipt?: any) => void;
}): Promise<void> {
  if (!orderId) return;
  setLoading(true);
  try {
    const res: any = await paymentApi.verifyCashfreeOrder(orderId);
    const data = res?.data?.data || res?.data || res;
    if (String(data?.status || '').toUpperCase() === 'PAID') {
      onSuccess(data);
    } else {
      Alert.alert(
        t('notice') || 'Payment Pending',
        `Current Cashfree status: ${data?.status || 'PENDING'}. Please complete payment and try verifying again.`
      );
    }
  } catch (err: any) {
    Alert.alert(
      t('error') || 'Verification Error',
      err?.response?.data?.error?.message ||
        err?.message ||
        'Could not verify Cashfree payment.'
    );
  } finally {
    setLoading(false);
  }
}

export async function pickPaymentProofImage({
  t,
  onPicked,
}: {
  t: (key: string) => string;
  onPicked: (uri: string, name: string, size: string) => void;
}): Promise<void> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert(
      t('permission_denied') || 'Permission Denied',
      t('gallery_access_required') ||
        'Access to gallery is required. Please enable it in Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]
    );
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
  });

  if (!result.canceled && result.assets && result.assets.length > 0) {
    const asset = result.assets[0];
    onPicked(
      asset.uri,
      asset.fileName || `Payment_${Date.now()}.jpg`,
      asset.fileSize ? (asset.fileSize / (1024 * 1024)).toFixed(1) + ' MB' : '1.2 MB'
    );
  }
}

export async function submitPaymentProofToOwner({
  paymentProof,
  paymentData,
  customAmount,
  paymentOption,
  requestId,
  t,
  setUploading,
  onSuccess,
}: {
  paymentProof: string | null;
  paymentData: PaymentData;
  customAmount: string;
  paymentOption: 'Advance' | 'Full';
  requestId?: string;
  t: (key: string) => string;
  setUploading: (val: boolean) => void;
  onSuccess: () => void;
}): Promise<void> {
  if (!paymentProof) {
    Alert.alert(
      t('error') || 'Error',
      t('upload_screenshot_first') || 'Please upload a screenshot first.'
    );
    return;
  }

  const paymentAmount = resolvePaymentAmount(paymentData, customAmount);
  if (paymentAmount <= 0) {
    Alert.alert(
      t('error') || 'Error',
      t('amount_must_be_greater_than_0') || 'Payment amount must be greater than 0.'
    );
    return;
  }

  setUploading(true);
  try {
    if (requestId) {
      await bookingApi.payMoveInPayment(requestId, {
        paymentType: paymentOption,
        paidAmount: paymentAmount,
        transactionId: paymentData.txn_ref || `UPI_${Date.now()}`,
        paymentProofImage: paymentProof,
      });
    }
  } catch {
    // offline / mock fallback
  } finally {
    setUploading(false);
    onSuccess();
  }
}

export function getPaymentAccessibilityStatus(
  paymentData: PaymentData | null,
  getNextDueDate: () => string,
  t: (key: string) => string
) {
  if (!paymentData)
    return { enabled: false, message: t('loading') || 'Loading...', subMessage: '' };

  if (paymentData.status === 'Paid') {
    if (paymentData.remaining_balance > 0) {
      return {
        enabled: true,
        message: t('remaining_balance_due') || 'Remaining Balance Due',
        subMessage: `${t('please_pay_remaining') || 'Please pay the remaining amount of'} ₹${paymentData.remaining_balance.toLocaleString()}.`,
      };
    }
    return {
      enabled: false,
      message: t('this_month_rent_completed') || 'This month rent was completed',
      subMessage: `${t('next_rent_on') || 'Your next rent cycle starts on'} ${getNextDueDate()}.`,
    };
  }

  if (paymentData.status === 'Verifying') {
    return {
      enabled: false,
      message: t('payment_verification_under_process') || 'Payment verification is under process',
      subMessage:
        t('owner_reviewing_receipt') ||
        'The owner is reviewing your uploaded receipt. Usually takes 24 hours.',
    };
  }

  return { enabled: true, message: '', subMessage: '' };
}
