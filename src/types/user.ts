import type { UserRole } from './auth';

// Object with key: "alarms", value: boolean
export type NotificationPreferences = {
  alarms: boolean;
};

// Array with possible values: "sms", "email"
export type NotificationChannel = 'sms' | 'email';

export type PreferredLanguage = 'en' | 'es';

export interface User {
  id: string;
  email: string;
  customerId?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  preferredLanguage: PreferredLanguage;
  tenantId: string;
  createdTime: string;
  lastLoginTs?: string;
  notificationChannels?: NotificationChannel[];
  notificationPreferences?: NotificationPreferences; 
}

export interface CreateUserRequest {
  email: string;
  customerId?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  preferredLanguage?: PreferredLanguage;
}

export interface UpdateUserRequest {
  customerId?: string;
  role?: UserRole;
  firstName?: string;
  lastName?: string;
  phone?: string;
  preferredLanguage?: PreferredLanguage;
}