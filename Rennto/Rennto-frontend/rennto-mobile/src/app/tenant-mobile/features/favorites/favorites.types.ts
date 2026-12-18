export interface TenantFavoritesItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantFavoritesItems = async (): Promise<TenantFavoritesItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantFavorites Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
