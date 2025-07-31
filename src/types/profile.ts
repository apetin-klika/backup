export interface Profile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string; // TODO: We do not need avatar for now
  phone?: string;
  company?: string; // TODO: Change to customer
  role?: string;
  createdTime: string;
  lastLogin?: string;
  // Additional fields from server response
  customerId?: string;
  tenantId?: string;
}
