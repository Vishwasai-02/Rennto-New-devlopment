import { apiClient } from './apiClient';

export const paymentApi = {
  getConfig: () => apiClient.get('/payments/config/'),
  invoices: () => apiClient.get('/rent/invoices/'),
  createOrder: (payload: unknown) => apiClient.post('/payments/orders/', payload),
  verifyCashfreeOrder: (orderId: string) =>
    apiClient.post('/payments/cashfree/verify/', { orderId }),
};
