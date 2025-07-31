import { baseApi } from './baseApi';

export interface DeviceProfileInfo {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  tenantId: string;
  profileData: {
    alarms: Array<{
      id: string;
      alarmType: string;
      createRules: Record<string, any>;
    }> | null;
  } | null;
}

interface GetDeviceProfilesParams {
  page?: number;
  limit?: number;
  textSearch?: string;
}

interface PagedDeviceProfilesResponse {
  data: DeviceProfileInfo[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

export const deviceProfilesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get all device profiles for the current tenant
    getDeviceProfiles: builder.query<DeviceProfileInfo[], GetDeviceProfilesParams | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        
        if (params && 'page' in params && params.page) {
          searchParams.append('page', params.page.toString());
        }
        if (params && 'limit' in params && params.limit) {
          searchParams.append('limit', params.limit.toString());
        }
        if (params && 'textSearch' in params && params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }
        
        const queryString = searchParams.toString();
        return `/deviceProfileInfo${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['DeviceProfile'],
      transformResponse: (response: PagedDeviceProfilesResponse): DeviceProfileInfo[] => {
        return response.data;
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to device profiles - user may not have proper role');
        }
        return response;
      },
    }),
    
    // Get device profile info by ID
    getDeviceProfileInfo: builder.query<DeviceProfileInfo, string>({
      query: (deviceProfileId) => `/deviceProfileInfo/${deviceProfileId}`,
      providesTags: (_result, _error, deviceProfileId) => [{ type: 'DeviceProfile', id: deviceProfileId }],
      // Transform error response to handle 403 gracefully
      transformErrorResponse: (response: { status: number; data?: unknown }, _meta, arg) => {
        if (response.status === 403) {
          console.warn(`Device profile ${arg} access denied - using fallback data`);
          // Return a structured error that won't cause retries
          return {
            status: 403,
            data: { message: 'Access forbidden to this device profile' },
            meta: { cached: true }, // Mark as cached to prevent retries
          };
        }
        return response;
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDeviceProfilesQuery,
  useLazyGetDeviceProfilesQuery,
  useGetDeviceProfileInfoQuery,
  useLazyGetDeviceProfileInfoQuery,
} = deviceProfilesApi;