import type {
  LatestTelemetryForDevices,
  LatestTelemetryForDevicesParams,
  TelemetryForDevice,
} from '../../types/telemetry';
import { baseApi } from './baseApi';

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
  }),
});

export const { useGetLatestTelemetryForDevicesQuery, useLazyGetLatestTelemetryForDevicesQuery } = telemetryApi;
