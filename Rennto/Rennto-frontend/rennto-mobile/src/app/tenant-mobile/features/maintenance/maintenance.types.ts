export interface TenantMaintenanceItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantMaintenanceItems = async (): Promise<TenantMaintenanceItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantMaintenance Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
