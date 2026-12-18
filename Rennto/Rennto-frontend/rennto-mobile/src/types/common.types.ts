export type UserRole = 'tenant' | 'owner' | 'admin';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}
