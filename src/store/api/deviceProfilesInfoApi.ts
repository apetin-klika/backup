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

interface GetDeviceProfileInfoParams {
  page?: number;
  limit?: number;
  textSearch?: string;
}

interface PagedDeviceProfileInfoResponse {
  data: DeviceProfileInfo[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

// Simple device profile interface for dropdown lists
interface DeviceProfileDropdownItem {
  id: string;
  name: string;
  type: string;
  isDefault: boolean;
}

export const deviceProfilesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get all device profiles for the current tenant
    getDeviceProfileInfos: builder.query<DeviceProfileInfo[], GetDeviceProfileInfoParams>({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();

        const page = params.page ?? 1;
        const limit = params.limit ?? 100;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }

        return `/deviceProfileInfo?${searchParams.toString()}`;
      },
      providesTags: ['DeviceProfile'],
      transformResponse: (response: PagedDeviceProfileInfoResponse): DeviceProfileInfo[] => {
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

    // Get simple list of device profiles for dropdown population
    getDeviceProfilesForDropdown: builder.query<DeviceProfileDropdownItem[], void>({
      query: () => '/deviceProfile/list',
      providesTags: ['DeviceProfile'],
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to device profiles list - user may not have appropriate permissions');
        }
        return response;
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDeviceProfileInfoQuery,
  useGetDeviceProfileInfosQuery,
  useLazyGetDeviceProfileInfoQuery,
  useLazyGetDeviceProfileInfosQuery,
  useGetDeviceProfilesForDropdownQuery,
  useLazyGetDeviceProfilesForDropdownQuery,
} = deviceProfilesApi;
