export interface OwnerDashboardItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerDashboardItems = async (): Promise<OwnerDashboardItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerDashboard Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
