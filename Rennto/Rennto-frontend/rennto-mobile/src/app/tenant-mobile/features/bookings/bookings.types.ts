export interface TenantBookingsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantBookingsItems = async (): Promise<TenantBookingsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantBookings Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
