import { Alert } from 'react-native';
import BASE_URL from '../../../../../config/Api';
import { axios } from '../OwnerPayments.constants';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface UseOwnerPaymentRemindersProps {
  checkReadOnly: () => boolean;
  tenantData: any[];
  selectedMonth: string;
  setLoading: (l: boolean) => void;
}

export function useOwnerPaymentReminders({
  checkReadOnly,
  tenantData,
  selectedMonth,
  setLoading,
}: UseOwnerPaymentRemindersProps) {
  const { t } = useLanguage();
  const handleSendReminder = async (
    tenantName: string,
    tenantPhone?: string,
    amount: number | null = null
  ) => {
    if (checkReadOnly()) return;
    if (!tenantPhone) {
      Alert.alert(t('error'), t('missing_phone_for_tenant', { name: tenantName }));
      return;
    }
    setLoading(true);
    axios
      .post(`${BASE_URL}/api/send-tenant-notification/`, {
        tenantPhone,
        title: amount ? 'Payment Request' : 'Rent Payment Reminder',
        message: amount
          ? `Hi ${tenantName}, please pay ₹${amount.toLocaleString()} for your rent.`
          : `Hi ${tenantName}, this is a reminder for your rent payment. Please pay as soon as possible.`,
        type: amount ? 'PAYMENT_REQUEST' : 'REMINDER',
        amount,
      })
      .catch(() => null)
      .finally(() => {
        setLoading(false);
        Alert.alert(t('success'), t('reminder_sent_success', { name: tenantName }));
      });
  };

  const handleSendReminderToAll = async () => {
    if (checkReadOnly()) return;
    const pendingTenants = tenantData.filter((t) => t.status === 'due');
    if (pendingTenants.length === 0) {
      Alert.alert(t('no_pending_payments_title'), t('all_tenants_paid_month'));
      return;
    }
    setLoading(true);
    Promise.all(
      pendingTenants.map((tenant) =>
        tenant.tenant_phone
          ? axios
              .post(`${BASE_URL}/api/send-tenant-notification/`, {
                tenantPhone: tenant.tenant_phone,
                title: 'Urgent Rent Payment Reminder',
                message: `Hi ${tenant.name}, rent payment of ₹${tenant.amount.toLocaleString()} for ${selectedMonth} is due.`,
                type: 'REMINDER',
                amount: tenant.amount,
              })
              .catch(() => null)
          : Promise.resolve()
      )
    ).finally(() => {
      setLoading(false);
      Alert.alert(t('success'), t('reminders_sent_all_pending', { count: String(pendingTenants.length) }));
    });
  };

  return {
    handleSendReminder,
    handleSendReminderToAll,
  };
}

