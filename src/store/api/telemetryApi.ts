import type {
  DeviceTimeseries,
  LatestTelemetryForDeviceParams,
  LatestTelemetryForDevices,
  LatestTelemetryForDevicesParams,
  TimeseriesTelemetry,
  DeviceAttribute,
  GetAttributesParams,
} from '../../types/telemetry';
import { baseApi } from './baseApi';
import { useEffect, useMemo, useState } from 'react';
import {
  getDataTimestamp,
  getDeviceMetricsFromTimeseries,
  getDeviceSnapshot,
  type DeviceSnapshot,
} from '../../components/devices/map/utils';
import { devicesApi, useGetDeviceByIdQuery } from './devicesApi';
import mockTimeseries from './mockTimeseries';
import { usePrevious } from '../../hooks/usePrevious';
import type { CustomerShortInfo } from './customersApi';
import { wsManager } from '../../services/websocketManager';
import type { TelemetryPushMessage, ServerMessage } from '../../types/websocket';

const DASHBOARD_PAGE_SIZE = 100;

export const telemetryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLatestTelemetryForDevices: builder.query<LatestTelemetryForDevices, LatestTelemetryForDevicesParams>({
      query: (_arg) => {
        const searchParams = new URLSearchParams();

        if (_arg.pageSize) {
          searchParams.append('limit', _arg.pageSize.toString() || '100');
        }

        if (_arg.page) {
          searchParams.append('page', _arg.page.toString());
        }

        if (_arg.keys && _arg.keys.length > 0) {
          searchParams.append('keys', _arg.keys.join(','));
        }

        if (_arg.customerIds && _arg.customerIds.length > 0) {
          searchParams.append('customerIds', _arg.customerIds.join(','));
        }

        if (_arg.deviceProfileId) {
          searchParams.append('deviceProfileId', _arg.deviceProfileId);
        }
        if (_arg.deviceTypes) {
          searchParams.append('deviceType', _arg.deviceTypes.join(','));
        }

        return {
          url: `/plugins/telemetry/latest?${searchParams.toString()}`,
          method: 'GET',
        };
      },
    }),
    getLatestTelemetryForDevice: builder.query<DeviceTimeseries[], LatestTelemetryForDeviceParams>({
      query: ({ deviceId, keys, startTs, endTs }) => {
        const searchParams = new URLSearchParams();

        if (keys && keys.length > 0) {
          searchParams.append('keys', keys.join(','));
        }

        if (startTs) {
          searchParams.append('startTs', startTs.toString());
        }

        if (endTs) {
          searchParams.append('endTs', endTs.toString());
        }
        return {
          url: `/plugins/telemetry/DEVICE/${deviceId}/values/timeseries?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      async onQueryStarted(_params, { dispatch }) {
        if (_params.deviceId) {
          dispatch(
            devicesApi.endpoints.getDeviceById.initiate(_params.deviceId, {
              forceRefetch: false,
              subscribe: false,
            }),
          );
        }
      },
      providesTags: (_result, _error, arg) => [{ type: 'LatestDeviceTelemetry', id: arg.deviceId }],

      // WebSocket streaming: update cached telemetry when real-time data arrives
      async onCacheEntryAdded(arg, { updateCachedData, cacheDataLoaded, cacheEntryRemoved }) {
        if (!arg.deviceId) return;

        let unsubscribeHandler: (() => void) | null = null;

        try {
          // Wait for the initial REST query to complete before attaching WS updates
          await cacheDataLoaded;

          // Connect WebSocket and subscribe to this device
          await wsManager.connect();
          wsManager.subscribeDevices([arg.deviceId]);

          // Listen for telemetry pushes and merge into the cached data
          unsubscribeHandler = wsManager.on('telemetry', (msg: ServerMessage) => {
            const telemetryMsg = msg as TelemetryPushMessage;
            if (telemetryMsg.deviceId !== arg.deviceId) return;

            updateCachedData((draft) => {
              // Merge incoming metrics into the existing DeviceTimeseries[] cache
              for (const [key, value] of Object.entries(telemetryMsg.data)) {
                const existing = draft.find((item) => item.key === key);
                if (existing) {
                  existing.value = value != null ? String(value) : null;
                  existing.ts = telemetryMsg.timestamp;
                } else {
                  draft.push({
                    key,
                    value: value != null ? String(value) : null,
                    ts: telemetryMsg.timestamp,
                  });
                }
              }
            });
          });
        } catch {
          // If WS connection fails, REST polling is still active as fallback
        }

        // Cleanup when this cache entry is removed (component unmounted)
        await cacheEntryRemoved;
        if (unsubscribeHandler) unsubscribeHandler();
        if (arg.deviceId) wsManager.unsubscribeDevices([arg.deviceId]);
      },
    }),
    getTimeseriesForDevice: builder.query<Record<string, TimeseriesTelemetry[]>, LatestTelemetryForDeviceParams>({
      query: ({ deviceId, keys, startTs, endTs, limit }) => {
        const searchParams = new URLSearchParams();

        if (keys && keys.length > 0) {
          searchParams.append('keys', keys.join(','));
        }

        if (startTs) {
          searchParams.append('startTs', startTs.toString());
        }

        if (endTs) {
          searchParams.append('endTs', endTs.toString());
        }

        if (limit) {
          searchParams.append('limit', limit.toString());
        }
        return {
          url: `/plugins/telemetry/DEVICE/${deviceId}/values/timeseries?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: Record<string, { ts: number; value: string | null }[]>) => {
        const result: Record<string, TimeseriesTelemetry[]> = {};
        Object.keys(response).forEach((key) => {
          result[key] = response[key].sort((a, b) => a.ts - b.ts);
        });
        return result;
      },
      providesTags: (_result, _error, arg) => [
        { type: 'DeviceTimeseries', id: `${arg.deviceId}-${arg.startTs}-${arg.endTs}` },
      ],
      // Aggressive caching for immutable telemetry data
      keepUnusedDataFor: 3600, // Keep data for 1 hour (default is 60 seconds)
    }),
    saveTelemetryForDevice: builder.mutation<
      void,
      { deviceId: string; telemetry: Record<string, string | number | null> }
    >({
      query: ({ deviceId, telemetry }) => ({
        url: `/plugins/telemetry/DEVICE/${deviceId}/values/timeseries`,
        method: 'POST',
        body: {
          timeseries: telemetry,
        },
      }),
      invalidatesTags: (_result, _error, arg) => [{ type: 'LatestDeviceTelemetry', id: arg.deviceId }],
    }),
    getAttributesForDevice: builder.query<DeviceAttribute[], GetAttributesParams>({
      query: ({ deviceId, scope, keys }) => {
        const searchParams = new URLSearchParams();

        if (keys && keys.length > 0) {
          searchParams.append('keys', keys.join(','));
        }

        const scopePath = scope ? `/${scope}` : '';
        return {
          url: `/plugins/telemetry/DEVICE/${deviceId}/values/attributes${scopePath}?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      async onQueryStarted(_params, { dispatch }) {
        if (_params.deviceId) {
          dispatch(
            devicesApi.endpoints.getDeviceById.initiate(_params.deviceId, {
              forceRefetch: false,
              subscribe: false,
            }),
          );
        }
      },
      providesTags: (_result, _error, arg) => [
        { type: 'DeviceAttributes', id: `${arg.deviceId}-${arg.scope || 'all'}` },
      ],
    }),
    saveDeviceAttributes: builder.mutation<
      { attributes: DeviceAttribute[] },
      { deviceId: string; scope: 'SERVER_SCOPE' | 'SHARED_SCOPE' | 'CLIENT_SCOPE'; attributes: Record<string, unknown> }
    >({
      query: ({ deviceId, scope, attributes }) => ({
        url: `/plugins/telemetry/${deviceId}/${scope}`,
        method: 'POST',
        body: { attributes },
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: 'DeviceAttributes', id: `${arg.deviceId}-${arg.scope}` },
        { type: 'DeviceAttributes', id: `${arg.deviceId}-all` },
      ],
    }),
    deleteDeviceAttributes: builder.mutation<
      void,
      { deviceId: string; scope: 'SERVER_SCOPE' | 'SHARED_SCOPE'; keys: string[] }
    >({
      query: ({ deviceId, scope, keys }) => ({
        url: `/plugins/telemetry/${deviceId}/${scope}?keys=${keys.join(',')}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: 'DeviceAttributes', id: `${arg.deviceId}-${arg.scope}` },
        { type: 'DeviceAttributes', id: `${arg.deviceId}-all` },
      ],
    }),
  }),
});

export const {
  useGetLatestTelemetryForDevicesQuery,
  useLazyGetLatestTelemetryForDevicesQuery,
  useGetLatestTelemetryForDeviceQuery,
  useGetTimeseriesForDeviceQuery,
  useSaveTelemetryForDeviceMutation,
  useGetAttributesForDeviceQuery,
  useSaveDeviceAttributesMutation,
  useDeleteDeviceAttributesMutation,
} = telemetryApi;

export const useGetDeviceSnapshot = (deviceId: string | undefined, keys?: string[], pollingInterval = 60000) => {
  const { data, isLoading, refetch } = telemetryApi.useGetLatestTelemetryForDeviceQuery(
    {
      deviceId,
      keys,
    },
    {
      skip: !deviceId,
      refetchOnMountOrArgChange: true,
      pollingInterval,
    },
  );

  const prevPollingInterval = usePrevious(pollingInterval);

  const { data: deviceData } = useGetDeviceByIdQuery(deviceId as string, {
    skip: !deviceId,
  });

  useEffect(() => {
    if (prevPollingInterval != undefined && prevPollingInterval !== pollingInterval) {
      refetch();
    }
  }, [pollingInterval, prevPollingInterval, refetch]);

  const deviceSnapshot = useMemo(() => {
    if (!data || !deviceId || !deviceData) return undefined;

    return {
      id: deviceId,
      name: deviceData?.name,
      label: deviceData?.label,
      type: deviceData?.type,
      dataTimestamp: getDataTimestamp(data),
      ...getDeviceMetricsFromTimeseries(data),
    } as DeviceSnapshot;
  }, [data, deviceId, deviceData]);

  return {
    data: deviceSnapshot,
    isLoading,
  };
};

interface UseGetDeviceSnapshotsParams {
  skip?: boolean;
  deviceProfileId?: string;
  deviceType?: string[];
  assignedCustomers?: CustomerShortInfo[];
}

export const useGetDeviceSnapshots = ({
  skip,
  deviceProfileId,
  deviceType,
  assignedCustomers,
}: UseGetDeviceSnapshotsParams) => {
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<DeviceSnapshot[] | undefined>(undefined);
  const [fetchTelemetryForDevices, { data: telemetryData }] = telemetryApi.useLazyGetLatestTelemetryForDevicesQuery();

  const [telemetryDataLoading, setTelemetryDataLoading] = useState(false);

  const assignedCustomerIds = useMemo(() => assignedCustomers?.map((c) => c.id) ?? [], [assignedCustomers]);

  useEffect(() => {
    if (skip) return;
    setTelemetryDataLoading(true);
    fetchTelemetryForDevices(
      {
        page,
        pageSize: DASHBOARD_PAGE_SIZE,
        deviceProfileId,
        deviceTypes: deviceType,
        customerIds: assignedCustomerIds,
      },
      true,
    );
  }, [assignedCustomerIds, deviceProfileId, deviceType, fetchTelemetryForDevices, page, skip]);

  useEffect(() => {
    if (telemetryData) {
      setData((prev) => [...(prev || []), ...(telemetryData?.data || []).map(getDeviceSnapshot)]);
      if (telemetryData.hasNext) {
        setPage((prev) => prev + 1);
      } else {
        setTelemetryDataLoading(false);
      }
    }
  }, [telemetryData]);

  return {
    data,
    isLoading: telemetryDataLoading,
  };
};

export const mockGetTimeseriesForDevice = ({
  keys,
  startTs,
  endTs,
}: {
  keys?: string[];
  startTs?: number;
  endTs?: number;
}) => {
  const result: Record<string, { ts: number; value: string | null }[]> = {};

  (keys || Object.keys(mockTimeseries)).forEach((key) => {
    if (mockTimeseries[key as keyof typeof mockTimeseries]) {
      result[key] = mockTimeseries[key as keyof typeof mockTimeseries].filter(
        (point) => (!startTs || point.ts >= startTs) && (!endTs || point.ts <= endTs),
      );
    }
  });

  return result;
};
