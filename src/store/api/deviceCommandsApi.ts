import { baseApi } from './baseApi';
import type { DeviceCommand, DeviceCommandsResponse, GetDeviceCommandsParams } from '../../types/deviceCommand';

// Device Commands API endpoints
export const deviceCommandsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get device commands with pagination and date filtering
    getDeviceCommands: builder.query<
      { deviceCommands: DeviceCommand[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetDeviceCommandsParams
    >({
      query: ({ deviceId, ...params }) => {
        const searchParams = new URLSearchParams();

        // Set default values
        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        if (params.startDate) {
          searchParams.append('startDate', params.startDate);
        }
        if (params.endDate) {
          searchParams.append('endDate', params.endDate);
        }

        return `/device/${deviceId}/commands?${searchParams.toString()}`;
      },
      providesTags: (_result, _error, { deviceId }) => [
        { type: 'DeviceCommand' as const, id: deviceId },
        { type: 'DeviceCommand' as const, id: 'LIST' },
      ],
      transformResponse: (response: DeviceCommandsResponse) => {
        return {
          deviceCommands: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),
  }),
  overrideExisting: false,
});

// Export hooks for usage in functional components
export const {
  useGetDeviceCommandsQuery,
  useLazyGetDeviceCommandsQuery,
} = deviceCommandsApi;