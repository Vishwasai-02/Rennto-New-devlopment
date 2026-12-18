export interface TenantPropertiesItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantPropertiesItems = async (): Promise<TenantPropertiesItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantProperties Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
