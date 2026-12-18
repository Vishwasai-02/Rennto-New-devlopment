export interface OwnerMaintenanceItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerMaintenanceItems = async (): Promise<OwnerMaintenanceItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerMaintenance Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
