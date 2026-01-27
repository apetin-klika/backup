export interface Site {
  id: string;
  tenantId: string;
  customerId: string;
  name: string;
  latitude: number;
  longitude: number;
  notes: string | null;
  createdTime: string;
  updatedTime: string;
}

export interface SiteCreateRequest {
  name: string;
  customerId: string;
  latitude: number;
  longitude: number;
  notes?: string | null;
}

export interface SiteUpdateRequest {
  name?: string;
  latitude?: number;
  longitude?: number;
  notes?: string | null;
}

export interface SiteFormData {
  name: string;
  customerId: string;
  latitude: string;
  longitude: string;
  notes: string;
}
