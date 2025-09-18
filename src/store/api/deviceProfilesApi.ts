import { baseApi } from './baseApi';
import type { DeviceProfile } from '../../types/deviceProfile';

interface GetDeviceProfilesParams {
  page?: number;
  limit?: number;
  textSearch?: string;
}

interface SaveDeviceProfileRequest {
  name: string;
  description?: string;
  isDefault?: boolean;
  profileData?: any; // JSON data
}

interface UpdateDeviceProfileRequest extends SaveDeviceProfileRequest {
  id: string;
}

interface DeviceProfilesListResponse {
  data: DeviceProfile[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

export const deviceProfilesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get device profiles with pagination and filtering
    getDeviceProfiles: builder.query<
      { deviceProfiles: DeviceProfile[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetDeviceProfilesParams
    >({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();

        // Set default values
        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }

        return `/deviceProfile?${searchParams.toString()}`;
      },
      providesTags: ['DeviceProfile'],
      transformResponse: (response: DeviceProfilesListResponse) => {
        return {
          deviceProfiles: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get device profile by ID
    getDeviceProfile: builder.query<DeviceProfile, string>({
      query: (deviceProfileId) => `/deviceProfile/${deviceProfileId}`,
      providesTags: (_result, _error, deviceProfileId) => [{ type: 'DeviceProfile', id: deviceProfileId }],
      transformErrorResponse: (response: { status: number; data?: unknown }, _meta, arg) => {
        if (response.status === 403) {
          console.warn(`Device profile ${arg} access denied`);
          return {
            status: 403,
            data: { message: 'Access forbidden to this device profile' },
            meta: { cached: true },
          };
        }
        return response;
      },
    }),

    // Save device profile (create)
    saveDeviceProfile: builder.mutation<DeviceProfile, SaveDeviceProfileRequest>({
      query: (deviceProfile) => ({
        url: '/deviceProfile',
        method: 'POST',
        body: deviceProfile,
      }),
      invalidatesTags: ['DeviceProfile'],
    }),

    // Update device profile
    updateDeviceProfile: builder.mutation<DeviceProfile, UpdateDeviceProfileRequest>({
      query: ({ id, ...deviceProfile }) => ({
        url: `/deviceProfile/${id}`,
        method: 'PUT',
        body: deviceProfile,
      }),
      invalidatesTags: ['DeviceProfile'],
    }),

    // Delete device profile
    deleteDeviceProfile: builder.mutation<void, string>({
      query: (deviceProfileId) => ({
        url: `/deviceProfile/${deviceProfileId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['DeviceProfile'],
    }),

    // Set device profile as default
    setDefaultDeviceProfile: builder.mutation<DeviceProfile, string>({
      query: (deviceProfileId) => ({
        url: `/deviceProfile/${deviceProfileId}/default`,
        method: 'POST',
      }),
      invalidatesTags: ['DeviceProfile'],
    }),
  }),
  overrideExisting: true, // Override existing endpoints
});

export const {
  useGetDeviceProfilesQuery,
  useLazyGetDeviceProfilesQuery,
  useGetDeviceProfileQuery,
  useLazyGetDeviceProfileQuery,
  useSaveDeviceProfileMutation,
  useUpdateDeviceProfileMutation,
  useDeleteDeviceProfileMutation,
  useSetDefaultDeviceProfileMutation,
} = deviceProfilesApi;
