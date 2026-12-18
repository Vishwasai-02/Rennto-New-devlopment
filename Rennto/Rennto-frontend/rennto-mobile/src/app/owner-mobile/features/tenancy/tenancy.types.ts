export interface OwnerTenancyItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerTenancyItems = async (): Promise<OwnerTenancyItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerTenancy Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
