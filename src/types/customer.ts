export interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

export interface Customer {
  title: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  address2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  additionalInfo?: string;

  id: string;
  tenantId?: string;
  createdTime: string; // ISO date string from API
  updatedTime: string; // ISO date string from API
  searchText?: string;
}

// Type for creating a new customer - excludes auto-generated fields
export interface CustomerCreateRequest {
  title: string; // Required field
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  address2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  additionalInfo?: string;
}

// Type for customer data from forms - all fields optional except title
export interface CustomerFormData {
  title: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  address2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  additionalInfo?: string;
}
