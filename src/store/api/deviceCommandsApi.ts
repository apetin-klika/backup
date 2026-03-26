import { baseApi } from './baseApi';
import type { DeviceCommand, DeviceCommandsResponse, GetDeviceCommandsParams, GetCommandsParams } from '../../types/deviceCommand';

// Request interface for sending commands
export interface SendDeviceCommandRequest {
  type: 'LEGACY';
  params: {
    imei?: string;
    nodeId?: string;
    commands: string[];
  };
}

// Device Commands API endpoints
export const deviceCommandsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Send command to device
    sendDeviceCommand: builder.mutation<DeviceCommand, { deviceId: string; body: SendDeviceCommandRequest }>({
      query: ({ deviceId, body }) => ({
        url: `/device/${deviceId}/command`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { deviceId }) => [
        { type: 'DeviceCommand' as const, id: deviceId },
        { type: 'DeviceCommand' as const, id: 'LIST' },
      ],
    }),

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

    // Get all commands across all accessible devices (network-level)
    getCommands: builder.query<
      { deviceCommands: DeviceCommand[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetCommandsParams
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();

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
        if (params.customerId) {
          searchParams.append('customerId', params.customerId);
        }
        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }
        if (params.deviceType) {
          searchParams.append('deviceType', params.deviceType);
        }

        return `/command?${searchParams.toString()}`;
      },
      providesTags: (_result) =>
        _result
          ? [
              ..._result.deviceCommands.map(({ id }) => ({ type: 'DeviceCommand' as const, id })),
              { type: 'DeviceCommand' as const, id: 'LIST' },
            ]
          : [{ type: 'DeviceCommand' as const, id: 'LIST' }],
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
  useSendDeviceCommandMutation,
  useGetDeviceCommandsQuery,
  useLazyGetDeviceCommandsQuery,
  useGetCommandsQuery,
  useLazyGetCommandsQuery,
} = deviceCommandsApi;
