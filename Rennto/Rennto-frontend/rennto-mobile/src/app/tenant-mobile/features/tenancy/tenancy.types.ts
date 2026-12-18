export interface TenantTenancyItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantTenancyItems = async (): Promise<TenantTenancyItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantTenancy Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
