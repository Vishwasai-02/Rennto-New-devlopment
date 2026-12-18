export interface OwnerListingsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerListingsItems = async (): Promise<OwnerListingsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerListings Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
