export interface OwnerLeadsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerLeadsItems = async (): Promise<OwnerLeadsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerLeads Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
