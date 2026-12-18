export interface TenantPaymentsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantPaymentsItems = async (): Promise<TenantPaymentsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantPayments Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
