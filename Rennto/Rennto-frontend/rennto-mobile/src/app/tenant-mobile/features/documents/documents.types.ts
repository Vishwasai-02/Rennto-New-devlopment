export interface TenantDocumentsItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTenantDocumentsItems = async (): Promise<TenantDocumentsItem[]> => {
  return [
    {
      id: 'demo-1',
      title: 'Demo TenantDocuments Record',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};
