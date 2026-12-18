export interface OwnerReportsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerReportsItems = async (): Promise<OwnerReportsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerReports Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
