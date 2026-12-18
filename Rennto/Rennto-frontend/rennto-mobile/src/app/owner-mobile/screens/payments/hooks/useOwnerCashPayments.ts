import { useState } from 'react';
import { Alert } from 'react-native';
import BASE_URL from '../../../../../config/Api';
import {
  axios,
  getDynamicDueDate,
  getDynamicDueDateDisplay,
} from '../OwnerPayments.constants';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface UseOwnerCashPaymentsProps {
  checkReadOnly: () => boolean;
  setTenantData: React.Dispatch<React.SetStateAction<any[]>>;
}

export function useOwnerCashPayments({
  checkReadOnly,
  setTenantData,
}: UseOwnerCashPaymentsProps) {
  const { t } = useLanguage();
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showCashPartialModal, setShowCashPartialModal] = useState(false);
  const [cashPartialData, setCashPartialData] = useState({
    paidAmount: 0,
    remainingBalance: 0,
    remainingDueDate: '',
    remainingDueDateDisplay: '',
    tenantNote: '',
  });

  const handleFullCashPaid = (tenant: any) => {
    if (checkReadOnly()) return;
    Alert.alert(
      t('full_cash_payment_title'),
      t('confirm_full_cash_payment_msg', {
        amount: tenant.amount.toLocaleString(),
        name: tenant.name,
      }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('yes_full_paid'),
          onPress: async () => {
            setTenantData((prev) =>
              prev.map((t) =>
                t.id === tenant.id ? { ...t, status: 'paid', total_paid_so_far: t.total_rent } : t
              )
            );
            axios
              .post(`${BASE_URL}/api/update-payment/`, { txn_ref: tenant.txn_ref, status: 'SUCCESS' })
              .catch(() => null);
          },
        },
      ]
    );
  };

  const handleMarkAsCashPaid = (tenant: any) => {
    if (checkReadOnly()) return;
    setSelectedTenant(tenant);
    setCashPartialData({
      paidAmount: tenant.amount * 0.5,
      remainingBalance: tenant.amount * 0.5,
      remainingDueDate: getDynamicDueDate(10),
      remainingDueDateDisplay: getDynamicDueDateDisplay(10),
      tenantNote: tenant.description || '',
    });
    setShowCashPartialModal(true);
  };

  const handleSendMessage = async () => {
    if (checkReadOnly()) return;
    if (customMessage.trim() && selectedTenant?.tenant_phone) {
      await axios
        .post(`${BASE_URL}/api/send-tenant-notification/`, {
          tenantPhone: selectedTenant.tenant_phone || selectedTenant.phone,
          title: 'Message from Owner',
          message: customMessage,
        })
        .catch(() => null);
      Alert.alert(t('message_sent_title'), t('message_sent_to_tenant_msg', { name: selectedTenant.name }));
      setShowMessageModal(false);
      setCustomMessage('');
      setSelectedTenant(null);
    } else {
      Alert.alert(t('error'), t('enter_message_select_tenant'));
    }
  };

  const handleConfirmCashPartial = async () => {
    if (checkReadOnly()) return;
    if (selectedTenant?.txn_ref) {
      axios
        .post(`${BASE_URL}/api/update-payment/`, {
          txn_ref: selectedTenant.txn_ref,
          status: 'SUCCESS',
          remaining_balance: cashPartialData.remainingBalance,
          next_due_date: cashPartialData.remainingDueDate,
        })
        .catch(() => null);
    }

    setCustomMessage(
      `Hi ${selectedTenant.name}, you have paid ₹${cashPartialData.paidAmount.toLocaleString()} in cash out of ₹${selectedTenant.amount.toLocaleString()}. Remaining balance of ₹${cashPartialData.remainingBalance.toLocaleString()} is due by ${cashPartialData.remainingDueDateDisplay}.`
    );
    setShowMessageModal(true);
    setShowCashPartialModal(false);
  };

  return {
    selectedTenant,
    setSelectedTenant,
    customMessage,
    setCustomMessage,
    showMessageModal,
    setShowMessageModal,
    showCashPartialModal,
    setShowCashPartialModal,
    cashPartialData,
    setCashPartialData,
    handleFullCashPaid,
    handleMarkAsCashPaid,
    handleSendMessage,
    handleConfirmCashPartial,
  };
}

