export interface OwnerTenantsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerTenantsItems = async (): Promise<OwnerTenantsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerTenants Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
