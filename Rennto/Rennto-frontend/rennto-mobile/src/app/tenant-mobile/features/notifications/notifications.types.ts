export interface TenantNotificationsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantNotificationsItems = async (): Promise<TenantNotificationsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantNotifications Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
