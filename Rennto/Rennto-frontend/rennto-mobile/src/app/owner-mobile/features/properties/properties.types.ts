export interface OwnerPropertiesItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerPropertiesItems = async (): Promise<OwnerPropertiesItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerProperties Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
