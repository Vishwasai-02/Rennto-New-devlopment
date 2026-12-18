export interface OwnerFinanceItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerFinanceItems = async (): Promise<OwnerFinanceItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerFinance Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
