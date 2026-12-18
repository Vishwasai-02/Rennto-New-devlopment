export interface OwnerInventoryItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerInventoryItems = async (): Promise<OwnerInventoryItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerInventory Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
