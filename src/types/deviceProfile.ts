export interface DeviceProfile {
  id: string;
  name: string;
  type: string; // Device profile type: AWARE, ALERT2, LWC, HWWS, etc.
  description?: string;
  isDefault?: boolean;
  profileData?: any; // JSON data - keeping flexible as requested
  tenantId: string;
  createdTime: string; // ISO date string from API
  updatedTime: string; // ISO date string from API
  searchText?: string;
}

// Type for creating a new device profile - excludes auto-generated fields
export interface DeviceProfileCreateRequest {
  name: string; // Required field
  type: string; // Required field: AWARE, ALERT2, LWC, HWWS, etc.
  description?: string;
  profileData?: any; // JSON data
}

// Type for device profile data from forms
export interface DeviceProfileFormData {
  name: string;
  type: string; // Required field: AWARE, ALERT2, LWC, HWWS, etc.
  description?: string;
  profileData?: string; // String representation for form input
}

// Paginated response type for device profiles
export interface DeviceProfilesResponse {
  deviceProfiles: DeviceProfile[];
  totalElements: number;
  totalPages: number;
  page: number;
  limit: number;
}