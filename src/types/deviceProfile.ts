export interface DeviceProfile {
  id: string;
  name: string;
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
  description?: string;
  isDefault?: boolean;
  profileData?: any; // JSON data
}

// Type for device profile data from forms
export interface DeviceProfileFormData {
  name: string;
  description?: string;
  isDefault?: boolean;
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