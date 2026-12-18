import { Ionicons } from '@expo/vector-icons';
import BASE_URL, { fetchWithAuth } from '../../../../config/Api';
import {
  OwnerPaymentHistoryItem,
  DEFAULT_PAYMENT_HISTORY,
  DEFAULT_EXPENSE_HISTORY,
  INITIAL_MOCK_PAYMENTS,
} from './OwnerPayments.mockData';

export type { OwnerPaymentHistoryItem };
export { DEFAULT_PAYMENT_HISTORY, DEFAULT_EXPENSE_HISTORY, INITIAL_MOCK_PAYMENTS };

export const axios = {
  get: async (url: string, config: any = {}) => {
    const res = await fetchWithAuth(url, { ...config, method: 'GET' });
    const data = await res.json().catch(() => null);
    return res.ok ? { data, status: res.status } : Promise.reject({ response: { data, status: res.status } });
  },
  post: async (url: string, body: any, config: any = {}) => {
    const res = await fetchWithAuth(url, {
      ...config,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(config.headers || {}) },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return res.ok ? { data, status: res.status } : Promise.reject({ response: { data, status: res.status } });
  },
};

export const COLORS = {
  primaryBlue: '#8B5CF6',
  successGreen: '#22C55E',
  warningOrange: '#F59E0B',
  dangerRed: '#EF4444',
  background: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  textLight: '#94A3B8',
  glassBg: 'rgba(255, 255, 255, 0.8)',
  glassBorder: 'rgba(255, 255, 255, 0.3)',
};

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const STATUS_CONFIG: Record<string, { bg: string; color: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  paid: { bg: '#F0FDF4', color: '#22C55E', label: 'PAID', icon: 'checkmark-circle' },
  due: { bg: '#FFF7ED', color: '#F59E0B', label: 'DUE', icon: 'time' },
  request_sent: { bg: '#FEF3C7', color: '#F59E0B', label: 'REQUEST SENT', icon: 'time' },
  default: { bg: '#F1F5F9', color: '#64748B', label: 'UNKNOWN', icon: 'help-circle' },
};

export const getStatusStyle = (status: string) => STATUS_CONFIG[status] || STATUS_CONFIG.default;

export const getDynamicDueDate = (daysOffset = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
};

export const getDynamicDueDateDisplay = (daysOffset = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
};

export const resolveUrl = (url?: string | null) =>
  !url ? null : url.startsWith('http') ? url : `${BASE_URL}${url}`;

export const validateUpi = (id: string, t?: (k: any) => string) => {
  const tr = t || ((k: string) => k);
  return !id
    ? tr('upi_required_err')
    : id.length > 30
    ? tr('upi_max_chars_err')
    : /\s/.test(id)
    ? tr('upi_spaces_err')
    : (id.match(/@/g) || []).length !== 1
    ? tr('upi_at_symbol_err')
    : !/^[a-zA-Z0-9.\-_]+@[a-zA-Z]{2,}$/.test(id)
    ? tr('invalid_upi_format')
    : '';
};

export const validatePhone = (phone: string, t?: (k: any) => string) => {
  const tr = t || ((k: string) => k);
  return !phone
    ? tr('phone_required')
    : phone.length !== 10
    ? tr('enter_10_digit_number')
    : '';
};

export const cleanUpiText = (text: string) => {
  let cleaned = text.replace(/\s/g, '').toLowerCase();
  if (cleaned.includes('@')) {
    const parts = cleaned.split('@');
    let prefix = parts[0];
    if (/^\d+$/.test(prefix)) prefix = prefix.slice(0, 10);
    const suffix = parts.slice(1).join('').replace(/@/g, '');
    return `${prefix}@${suffix}`;
  }
  return /^\d+$/.test(cleaned) ? cleaned.slice(0, 10) : cleaned;
};

export const buildInitialUiData = () => [];

export const processPaymentData = (rawData: any[]) => {
  const tenantAgg = new Map<string, { total_paid: number; latest_total_rent: number }>();
  rawData.forEach((item: any) => {
    const key = item.tenant_phone || item.tenant_name || 'Unknown';
    const amt = Number(item.amount || 0);
    const rent = Number(item.total_rent || item.amount || 0);
    if (!tenantAgg.has(key)) {
      tenantAgg.set(key, { total_paid: 0, latest_total_rent: rent });
    } else if (rent > tenantAgg.get(key)!.latest_total_rent) {
      tenantAgg.get(key)!.latest_total_rent = rent;
    }
    const statusUpper = String(item.status || '').toUpperCase();
    const txTypeUpper = String(item.transaction_type || 'PAYMENT').toUpperCase();
    if (statusUpper === 'SUCCESS' || statusUpper === 'PAID') {
      if (txTypeUpper === 'REFUND') {
        tenantAgg.get(key)!.total_paid = Math.max(0, tenantAgg.get(key)!.total_paid - amt);
      } else {
        tenantAgg.get(key)!.total_paid += amt;
      }
    }
  });

  const formattedData = rawData.map((item: any, index: number) => {
    const date = new Date(item.created_at || Date.now());
    const agg = tenantAgg.get(item.tenant_phone || item.tenant_name || 'Unknown')!;
    const statusUpper = String(item.status || '').toUpperCase();
    const statusMap: Record<string, string> = {
      SUCCESS: 'paid',
      PAID: 'paid',
      FAILED: 'failed',
      REJECTED: 'failed',
    };
    const mappedStatus = statusMap[statusUpper] || 'due';
    const amt = Number(item.amount || 0);
    const totalRent = Number(item.total_rent || agg.latest_total_rent || amt);

    return {
      id: item.id || index,
      name: item.tenant_name || 'Unknown',
      room: item.property_name || 'N/A',
      floor_number: item?.floor_number ?? 'N/A',
      room_number: item?.room_number ?? 'N/A',
      bed_number: item?.bed_number ?? null,
      amount: amt,
      total_rent: totalRent,
      total_paid_so_far: agg.total_paid,
      dueDate: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      dueTime: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      status: mappedStatus,
      original_status: item.status,
      transaction_type: item.transaction_type || 'PAYMENT',
      paidDate: mappedStatus === 'paid' ? date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : null,
      paymentMethod:
        item.payment_method ||
        (item.gateway_name === 'CASHFREE' ? 'Cashfree' : item.payment_screenshot ? 'UPI' : mappedStatus === 'paid' ? 'Cash' : null),
      payment_screenshot: resolveUrl(item.payment_screenshot),
      txn_ref: item.txn_ref,
      tenant_phone: item.tenant_phone,
      description: item.description,
    };
  });

  const uniqueMap = new Map<string, any>();
  const priorityMap: Record<string, number> = { due: 3, paid: 2, failed: 1 };
  formattedData.forEach((item) => {
    const key = item.tenant_phone || item.name;
    const existing = uniqueMap.get(key);
    (!existing || (priorityMap[item.status] || 0) > (priorityMap[existing.status] || 0)) && uniqueMap.set(key, item);
  });

  const uniqueData = Array.from(uniqueMap.values());
  const uiData = uniqueData.map((t) => ({
    ...t,
    status: (t.total_rent || 0) - (t.total_paid_so_far || 0) > 0 ? 'due' : 'paid',
  }));

  const queue = uniqueData
    .filter((item) => (item.payment_screenshot || (item.txn_ref && item.txn_ref.startsWith('CASH-'))) && item.status === 'due')
    .map((item) => ({
      id: item.id,
      tenantId: item.id,
      name: item.name,
      room: item.room,
      amount: item.amount,
      total_rent: item.total_rent,
      total_paid_so_far: item.total_paid_so_far,
      proofImage: item.payment_screenshot,
      timestamp: `${item.dueDate}, ${item.dueTime}`,
      txn_ref: item.txn_ref,
      tenant_phone: item.tenant_phone,
      description: item.description,
    }));

  const collected = Math.max(
    0,
    formattedData
      .filter((t) => t.status === 'paid')
      .reduce((sum, t) => (String(t.transaction_type).toUpperCase() === 'REFUND' ? sum - t.amount : sum + t.amount), 0)
  );
  const pending = uniqueData.reduce((sum, t) => sum + Math.max(0, (t.total_rent || 0) - (t.total_paid_so_far || 0)), 0);
  const collectedCount = formattedData.filter((t) => t.status === 'paid' && String(t.transaction_type).toUpperCase() !== 'REFUND').length;
  const pendingCount = uniqueData.filter((t) => (t.total_rent || 0) - (t.total_paid_so_far || 0) > 0).length;
  const cashCount = formattedData.filter((t) => String(t.paymentMethod || '').toUpperCase() === 'CASH').length;

  return {
    uiData,
    queue,
    stats: {
      collected,
      pending,
      tenants: uniqueData.length,
      collectedCount,
      pendingCount,
      cashCount,
    },
  };
};

export const filterTenants = (
  tenantData: any[],
  selectedMonth: string,
  selectedDate: Date,
  filterByDate: boolean,
  filterTab: 'all' | 'due' | 'paid'
) => {
  return tenantData.filter((tenant) => {
    try {
      const monthTag = `${selectedMonth.slice(0, 3)} ${selectedMonth.split(' ')[1]}`;
      const dateTag = selectedDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const matchesDate = filterByDate
        ? tenant.dueDate === dateTag || tenant.paidDate === dateTag
        : tenant.dueDate?.includes(monthTag) || tenant.paidDate?.includes(monthTag);

      let matchesTab = true;
      switch (filterTab) {
        case 'due':
          matchesTab = tenant.status === 'due';
          break;
        case 'paid':
          matchesTab = tenant.status === 'paid';
          break;
        case 'all':
        default:
          matchesTab = true;
          break;
      }

      return matchesDate && matchesTab;
    } catch {
      return true;
    }
  });
};
