export interface OwnerBuildingsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerBuildingsItems = async (): Promise<OwnerBuildingsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerBuildings Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
