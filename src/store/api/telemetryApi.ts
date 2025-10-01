import { useAppSelector } from '../index';
import type {
  DeviceTimeseries,
  LatestTelemetryForDeviceParams,
  LatestTelemetryForDevices,
  LatestTelemetryForDevicesParams,
  TelemetryForDevice,
  TimeseriesTelemetry,
  DeviceAttribute,
  GetAttributesParams,
} from '../../types/telemetry';
import { baseApi } from './baseApi';
import { useMemo } from 'react';
import {
  getDataTimestamp,
  getDeviceMetricsFromTimeseries,
  type DeviceSnapshot,
} from '../../components/devices/map/utils';
import { devicesApi } from './devicesApi';

export const telemetryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLatestTelemetryForDevices: builder.query<LatestTelemetryForDevices['data'], LatestTelemetryForDevicesParams>({
      queryFn: async (_arg, _queryApi, _extraOptions, fetchWithBQ) => {
        let page = 1;
        let telemetry: TelemetryForDevice[] = [];

        const getTelemetryForDevices = async () => {
          const searchParams = new URLSearchParams();
          const pageSize = 100;

          searchParams.append('page', page.toString());
          searchParams.append('limit', pageSize.toString());

          if (_arg.keys && _arg.keys.length > 0) {
            searchParams.append('keys', _arg.keys.join(','));
          }

          if (_arg.customerIds && _arg.customerIds.length > 0) {
            searchParams.append('customerIds', _arg.customerIds.join(','));
          }

          if (_arg.deviceProfileId) {
            searchParams.append('deviceProfileId', _arg.deviceProfileId);
          }
          const result = await fetchWithBQ(`/plugins/telemetry/latest?${searchParams.toString()}`);

          if (result.error) {
            throw result.error;
          }

          const data = result.data as LatestTelemetryForDevices;
          telemetry = telemetry.concat(data.data);

          if (data && data.hasNext) {
            page += 1;
            return getTelemetryForDevices();
          }

          return telemetry;
        };

        const result = await getTelemetryForDevices();

        return {
          data: result,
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
    }),
    getTimeseriesForDevice: builder.query<Record<string, TimeseriesTelemetry[]>, LatestTelemetryForDeviceParams>({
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
    }),
  }),
});

export const {
  useGetLatestTelemetryForDevicesQuery,
  useLazyGetLatestTelemetryForDevicesQuery,
  useGetLatestTelemetryForDeviceQuery,
  useGetTimeseriesForDeviceQuery,
  useGetAttributesForDeviceQuery,
} = telemetryApi;

export const useGetDeviceSnapshot = (deviceId: string | undefined, keys?: string[]) => {
  const { data, isLoading, isFetching } = telemetryApi.useGetLatestTelemetryForDeviceQuery(
    {
      deviceId,
      keys,
    },
    {
      skip: !deviceId,
      refetchOnMountOrArgChange: true,
    },
  );

  const apiState = useAppSelector((state) => state.api);

  const deviceSnapshot = useMemo(() => {
    if (!data || !deviceId) return undefined;

    const deviceResult = devicesApi.endpoints.getDeviceById.select(deviceId)({
      api: apiState,
    });

    return {
      id: deviceId,
      name: deviceResult.data?.name || '',
      dataTimestamp: getDataTimestamp(data),
      ...getDeviceMetricsFromTimeseries(data),
    } as DeviceSnapshot;
  }, [data, deviceId, apiState]);

  return {
    data: deviceSnapshot,
    isLoading: isLoading || isFetching,
  };
};
