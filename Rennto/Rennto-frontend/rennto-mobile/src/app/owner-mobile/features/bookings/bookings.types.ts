export interface OwnerBookingsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchOwnerBookingsItems = async (): Promise<OwnerBookingsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo OwnerBookings Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
