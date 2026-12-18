import { useState } from 'react';
import { Alert } from 'react-native';
import BASE_URL from '../../../../../config/Api';
import { axios } from '../OwnerPayments.constants';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface UsePaymentVerificationProps {
  checkReadOnly: () => boolean;
  fetchPayments: (isBackground?: boolean) => Promise<void>;
}

export function usePaymentVerification({
  checkReadOnly,
  fetchPayments,
}: UsePaymentVerificationProps) {
  const { t } = useLanguage();
  const [selectedProof, setSelectedProof] = useState<any>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showPartialPaymentModal, setShowPartialPaymentModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRejectProof, setSelectedRejectProof] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);

  const [partialPaymentData, setPartialPaymentData] = useState({
    paidAmount: 0,
    remainingBalance: 0,
    remainingDueDate: '',
    remainingDueDateDisplay: '',
    tenantNote: '',
  });

  const [verificationQueue, setVerificationQueue] = useState<any[]>([
    {
      id: 2,
      tenantId: 2,
      name: 'Aarav Sharma',
      room: 'Luxury Stay PG',
      amount: 8000,
      total_rent: 8000,
      total_paid_so_far: 0,
      proofImage: null,
      timestamp: 'Today, 10:30 AM',
      txn_ref: 'CASH-902',
      tenant_phone: '9876543211',
      description: 'Will pay remaining balance in cash',
    },
  ]);

  const handleVerifyPayment = async (
    proofId: any,
    tenantId: any,
    txn_ref: string,
    tenantPhone?: string,
    tenantName?: string
  ) => {
    if (checkReadOnly()) return;
    setVerificationQueue((prev) => prev.filter((item) => item.txn_ref !== txn_ref));
    setShowVerifyModal(false);

    axios
      .post(`${BASE_URL}/api/update-payment/`, { txn_ref, status: 'SUCCESS' })
      .catch(() => null);
    tenantPhone &&
      axios
        .post(`${BASE_URL}/api/send-tenant-notification/`, {
          tenantPhone,
          title: 'Payment Verified!',
          message: `Hi ${tenantName || 'Tenant'}, your rent payment has been successfully verified.`,
        })
        .catch(() => null);

    Alert.alert(t('success'), t('payment_verified_notified'));
    fetchPayments(true);
  };

  const handleRejectPayment = (
    proofId: any,
    txn_ref: string,
    tenantPhone?: string,
    tenantName?: string
  ) => {
    setShowVerifyModal(false);
    setTimeout(() => {
      setSelectedRejectProof({ proofId, txn_ref, tenantPhone, tenantName });
      setRejectionReason('');
      setShowRejectModal(true);
    }, 350);
  };

  const submitRejectPayment = async () => {
    if (checkReadOnly() || !selectedRejectProof) return;
    const { txn_ref, tenantPhone, tenantName } = selectedRejectProof;
    if (!rejectionReason.trim()) {
      Alert.alert(t('error'), t('enter_rejection_reason_err'));
      return;
    }
    setVerificationQueue((prev) => prev.filter((item) => item.txn_ref !== txn_ref));
    setShowRejectModal(false);
    setShowVerifyModal(false);

    axios
      .post(`${BASE_URL}/api/update-payment/`, {
        txn_ref,
        status: 'FAILED',
        rejection_reason: rejectionReason,
      })
      .catch(() => null);
    tenantPhone &&
      axios
        .post(`${BASE_URL}/api/send-tenant-notification/`, {
          tenantPhone,
          title: 'Payment Rejected',
          message: `Hi ${tenantName || 'Tenant'}, payment proof was rejected. Reason: ${rejectionReason}`,
        })
        .catch(() => null);

    Alert.alert(t('rejected'), t('payment_proof_rejected_msg'));
    setSelectedRejectProof(null);
    fetchPayments(true);
  };

  const handleSetReminder = async (proof: any) => {
    proof?.txn_ref &&
      axios
        .post(`${BASE_URL}/api/update-payment/`, {
          txn_ref: proof.txn_ref,
          status: 'SUCCESS',
          remaining_balance: partialPaymentData.remainingBalance,
          next_due_date: partialPaymentData.remainingDueDate,
        })
        .catch(() => null);

    proof?.tenant_phone &&
      axios
        .post(`${BASE_URL}/api/send-tenant-notification/`, {
          tenantPhone: proof.tenant_phone,
          title: 'Partial Payment — Remaining Balance',
          message: `Hi ${proof.name || 'Tenant'}, please pay remaining balance of ₹${partialPaymentData.remainingBalance} by ${partialPaymentData.remainingDueDateDisplay}.`,
        })
        .catch(() => null);

    setShowPartialPaymentModal(false);
    setShowVerifyModal(false);
    Alert.alert(t('success'), t('partial_payment_confirmed_msg'));
    fetchPayments(true);
  };

  return {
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
  };
}
