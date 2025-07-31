export interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

export interface Customer {
  additionalInfo: string | null;
  address: string | null;
  address2: string | null;
  city: string | null;
  country: string | null;
  createdTime: string; // ISO date string from API
  email: string | null;
  id: string;
  name: string | null;
  phone: string | null;
  public: boolean | null;
  searchText: string | null;
  state: string | null;
  tenantId: string;
  title: string | null;
  updatedTime: string; // ISO date string from API
  zip: string | null;
}
