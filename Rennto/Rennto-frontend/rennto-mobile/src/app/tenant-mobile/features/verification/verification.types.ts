export interface TenantVerificationItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantVerificationItems = async (): Promise<TenantVerificationItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantVerification Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
