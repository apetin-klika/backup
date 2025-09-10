import type { LatestTelemetryForDevices, LatestTelemetryForDevicesParams } from '../../types/telemetry';
import { baseApi } from './baseApi';

export const telemetryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLatestTelemetryForDevices: builder.query<LatestTelemetryForDevices, LatestTelemetryForDevicesParams>({
      query: (params) => {
        const searchParams = new URLSearchParams();

        const page = params.page ?? 1;
        const pageSize = params.pageSize ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', pageSize.toString());

        if (params.keys && params.keys.length > 0) {
          searchParams.append('keys', params.keys.join(','));
        }

        if (params.customerIds && params.customerIds.length > 0) {
          searchParams.append('customerIds', params.customerIds.join(','));
        }

        if (params.deviceProfileId) {
          searchParams.append('deviceProfileId', params.deviceProfileId);
        }

        return `/plugins/telemetry/latest?${searchParams.toString()}`;
      },
    }),
  }),
});

export const { useGetLatestTelemetryForDevicesQuery, useLazyGetLatestTelemetryForDevicesQuery } = telemetryApi;
