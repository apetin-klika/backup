import { baseApi } from './baseApi';
import type { Alarm, AlarmsResponse, GetAlarmsParams, GetEntityAlarmsParams, BatchAlarmActionRequest, BatchAlarmActionResponse } from '../../types/alarm';
// import { getHasUnacknowledgedFromWsMessage } from '../../utils/websocket';
// import { wsManager } from '../../services/websocketManager';

// Alarms API endpoints
export const alarmsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get all alarms with filtering
    getAlarms: builder.query<
      { alarms: Alarm[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetAlarmsParams
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();

        // Set default values
        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        // Add optional filtering parameters
        if (params.statusList && params.statusList.length > 0) {
          searchParams.append('statusList', params.statusList.join(','));
        }
        if (params.severityList && params.severityList.length > 0) {
          searchParams.append('severityList', params.severityList.join(','));
        }
        if (params.typeList && params.typeList.length > 0) {
          searchParams.append('typeList', params.typeList.join(','));
        }
        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }
        if (params.customerIds && params.customerIds.length > 0) {
          searchParams.append('customerIds', params.customerIds.join(','));
        }
        if (params.startDate) {
          searchParams.append('startDate', params.startDate);
        }
        if (params.endDate) {
          searchParams.append('endDate', params.endDate);
        }

        return `/alarms?${searchParams.toString()}`;
      },
      providesTags: (_result) =>
        _result
          ? [
              ..._result.alarms.map(({ id }) => ({ type: 'Alarm' as const, id })),
              { type: 'Alarm' as const, id: 'LIST' },
            ]
          : [{ type: 'Alarm' as const, id: 'LIST' }],
      transformResponse: (response: AlarmsResponse) => {
        return {
          alarms: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get alarms for a specific entity (device)
    getEntityAlarms: builder.query<
      { alarms: Alarm[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetEntityAlarmsParams
    >({
      query: ({ entityId, ...params }) => {
        const searchParams = new URLSearchParams();

        // Set default values
        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        // Add optional filtering parameters
        if (params.statusList && params.statusList.length > 0) {
          searchParams.append('statusList', params.statusList.join(','));
        }
        if (params.severityList && params.severityList.length > 0) {
          searchParams.append('severityList', params.severityList.join(','));
        }
        if (params.typeList && params.typeList.length > 0) {
          searchParams.append('typeList', params.typeList.join(','));
        }
        if (params.startDate) {
          searchParams.append('startDate', params.startDate);
        }
        if (params.endDate) {
          searchParams.append('endDate', params.endDate);
        }

        return `/alarm/DEVICE/${entityId}?${searchParams.toString()}`;
      },
      providesTags: (_result, _error, { entityId }) => [
        { type: 'Alarm' as const, id: entityId },
        { type: 'Alarm' as const, id: 'LIST' },
      ],
      transformResponse: (response: AlarmsResponse) => {
        return {
          alarms: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get single alarm by ID
    getAlarm: builder.query<Alarm, string>({
      query: (alarmId) => `/alarm/${alarmId}`,
      providesTags: (_result, _error, alarmId) => [{ type: 'Alarm' as const, id: alarmId }],
    }),

    // TODO rework after ITMR-573 implementation - BE endpoint + websocket
    /*
    // Lightweight status endpoint for app-wide banner polling
    getUnacknowledgedAlarmsStatus: builder.query<boolean, void>({
      query: () => '/alarms/hasunacknowledged',
      providesTags: [{ type: 'Alarm' as const, id: 'UNACK_STATUS' }],
      transformResponse: (response: { hasUnacknowledgedAlarms?: boolean }) => {
        return Boolean(response.hasUnacknowledgedAlarms);
      },
      async onCacheEntryAdded(_arg, { cacheDataLoaded, cacheEntryRemoved, updateCachedData }) {
        const unsubscribeHandlers: Array<() => void> = [];

        try {
          // Wait for the initial REST query to complete before attaching WS updates
          await cacheDataLoaded;
          await wsManager.connect();

          const wsEventTypes = ['unacknowledged_alarms_status'];

          for (const eventType of wsEventTypes) {
            const unsubscribe = wsManager.on(eventType, (message: unknown) => {
              const hasUnacknowledgedAlarms = getHasUnacknowledgedFromWsMessage(message);

              if (hasUnacknowledgedAlarms === null) {
                return;
              }

              updateCachedData(() => hasUnacknowledgedAlarms);
            });

            unsubscribeHandlers.push(unsubscribe);
          }
        } catch {
          // Keep REST polling active if WS connection/setup fails.
        }

        await cacheEntryRemoved;
        unsubscribeHandlers.forEach((unsubscribe) => unsubscribe());
      },
    }),
    */

    // Acknowledge alarm
    acknowledgeAlarm: builder.mutation<void, string>({
      query: (alarmId) => ({
        url: `/alarm/${alarmId}/ack`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, alarmId) => [
        { type: 'Alarm' as const, id: alarmId },
        { type: 'Alarm' as const, id: 'LIST' },
      ],
    }),

    // Clear alarm
    clearAlarm: builder.mutation<void, string>({
      query: (alarmId) => ({
        url: `/alarm/${alarmId}/clear`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, alarmId) => [
        { type: 'Alarm' as const, id: alarmId },
        { type: 'Alarm' as const, id: 'LIST' },
      ],
    }),

    // Batch alarm actions
    batchAlarmAction: builder.mutation<BatchAlarmActionResponse, BatchAlarmActionRequest>({
      query: (body) => ({
        url: '/alarms/batch',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { ids }) => [
        ...ids.map((id) => ({ type: 'Alarm' as const, id })),
        { type: 'Alarm' as const, id: 'LIST' },
      ],
    }),

    // Delete alarm
    deleteAlarm: builder.mutation<void, string>({
      query: (alarmId) => ({
        url: `/alarm/${alarmId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, alarmId) => [
        { type: 'Alarm' as const, id: alarmId },
        { type: 'Alarm' as const, id: 'LIST' },
      ],
    }),
  }),
  overrideExisting: false,
});

// Export hooks for usage in functional components
export const {
  useGetAlarmsQuery,
  useLazyGetAlarmsQuery,
  useGetEntityAlarmsQuery,
  useLazyGetEntityAlarmsQuery,
  useGetAlarmQuery,
  useLazyGetAlarmQuery,
  // useGetUnacknowledgedAlarmsStatusQuery,
  useAcknowledgeAlarmMutation,
  useClearAlarmMutation,
  useBatchAlarmActionMutation,
  useDeleteAlarmMutation,
} = alarmsApi;
