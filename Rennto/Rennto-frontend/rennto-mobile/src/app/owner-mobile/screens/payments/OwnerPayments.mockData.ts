export interface OwnerPaymentHistoryItem {
  id: number | string;
  tenant_name: string;
  property_name: string;
  floor_number: string;
  room_number: string;
  bed_number: string;
  amount: number;
  total_rent?: number;
  total_paid_so_far?: number;
  status: string;
  created_at: string;
  payment_method: string;
  payment_screenshot: string | null;
  txn_ref: string;
  tenant_phone: string;
  description: string;
}

// Demo/default mock data removed — real-time payments & expenses come from backend API.
export const DEFAULT_EXPENSE_HISTORY: any[] = [];
export const DEFAULT_PAYMENT_HISTORY: OwnerPaymentHistoryItem[] = [];
export const DEFAULT_TENANT_PAYMENTS: OwnerPaymentHistoryItem[] = [];
export const INITIAL_MOCK_PAYMENTS: OwnerPaymentHistoryItem[] = [];
