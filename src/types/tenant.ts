export interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

export interface Tenant {
  additionalInfo: string;
  address: string;
  address2: string;
  city: string;
  country: string;
  createdTime: Timestamp;
  email: string;
  id: string;
  name: string;
  phone: string;
  region: string;
  searchText: string;
  state: string;
  title: string;
  updatedTime: Timestamp;
  zip: string;
}
