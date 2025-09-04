import type { UserRole } from './auth';

export interface User {
  id: string;
  email: string;
  customerId?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  preferredLanguage: 'en' | 'es';
  enabled: boolean;
  tenantId: string;
  createdTime: string;
  updatedTime: string;
  searchText?: string;
}

export interface CreateUserRequest {
  email: string;
  customerId?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  preferredLanguage?: 'en' | 'es';
}

export interface UpdateUserRequest {
  customerId?: string;
  role?: UserRole;
  firstName?: string;
  lastName?: string;
  phone?: string;
  preferredLanguage?: 'en' | 'es';
}