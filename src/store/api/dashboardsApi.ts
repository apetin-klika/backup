import { useMemo } from 'react';
import { useAppSelector } from '../index';
import type { Dashboard } from '../../types';
import type { SaveDashboardRequest } from '../../types/dashboard';
import { deviceProfilesApi, type DeviceProfileInfo } from './deviceProfilesInfoApi';
import { baseApi } from './baseApi';
import { useGetCustomerDashboardsQuery } from './customersApi';

interface DashboardsListResponse {
  data: Dashboard[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

interface GetDashboardsParams {
  page?: number;
  limit?: number;
  textSearch?: string;
}

export interface DashboardWithDeviceProfile extends Dashboard {
  deviceProfile?: DeviceProfileInfo;
}

export const dashboardsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createDashboard: builder.mutation<Dashboard, SaveDashboardRequest>({
      query: (dashboard) => ({
        url: '/dashboard',
        method: 'POST',
        body: dashboard,
      }),
      invalidatesTags: (_result, _error, params) => {
        const tags: Array<{ type: 'Dashboard' | 'Customer'; id?: string }> = [{ type: 'Dashboard' }];

        for (const customerId of params.assignedCustomers || []) {
          tags.push({ type: 'Customer', id: `${customerId}-dashboard` });
        }
        return tags;
      },
    }),
    updateDashboard: builder.mutation<Dashboard, { id: string; dashboard: SaveDashboardRequest }>({
      query: ({ id, dashboard }) => ({
        url: `/dashboard/${id}`,
        method: 'PUT',
        body: dashboard,
      }),
      invalidatesTags: (_result, _error, params) => {
        const tags: Array<{ type: 'Dashboard' | 'Customer'; id?: string }> = [{ type: 'Dashboard' }];

        for (const customerId of params.dashboard?.assignedCustomers || []) {
          tags.push({ type: 'Customer', id: `${customerId}-dashboard` });
        }
        return tags;
      },
    }),
    deleteDashboard: builder.mutation<Dashboard, { dashboardId: string; customerIds?: string[] }>({
      query: ({ dashboardId }) => ({
        url: `/dashboard/${dashboardId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { customerIds }) => {
        const tags: Array<{ type: 'Dashboard' | 'Customer'; id?: string }> = [{ type: 'Dashboard' }];

        for (const customerId of customerIds || []) {
          tags.push({ type: 'Customer', id: `${customerId}-dashboard` });
        }
        return tags;
      },
    }),
    getDashboardById: builder.query<Dashboard, string>({
      query: (id) => ({
        url: `/dashboard/${id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, id) => [{ type: 'Dashboard', id }],
    }),
    getDashboards: builder.query<DashboardsListResponse, GetDashboardsParams>({
      query: ({ page, limit, textSearch }) => ({
        url: '/dashboard',
        method: 'GET',
        params: { page, limit, textSearch },
      }),
      async onQueryStarted(_params, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;

        const uniqueDeviceProfileIds = new Set(
          data.data
            .map((dashboard) => dashboard.config?.filters.deviceProfileId)
            .filter((id): id is string => id != null),
        );

        uniqueDeviceProfileIds.forEach((deviceProfileId) => {
          dispatch(
            deviceProfilesApi.endpoints.getDeviceProfileInfo.initiate(deviceProfileId, {
              forceRefetch: false,
              subscribe: false,
            }),
          );
        });
      },
      providesTags: ['Dashboard'],
    }),
  }),
});

export const {
  useCreateDashboardMutation,
  useGetDashboardByIdQuery,
  useGetDashboardsQuery,
  useDeleteDashboardMutation,
  useUpdateDashboardMutation,
} = dashboardsApi;

export const useDashboardsWithProfiles = (params: GetDashboardsParams, customerId?: string) => {
  const dashboards = useGetDashboardsQuery(params, { skip: Boolean(customerId) });
  const customerDashboards = useGetCustomerDashboardsQuery(
    {
      ...params,
      customerId: customerId || '',
    },
    { skip: !customerId },
  );
  const { data: customerDashboardData } = customerDashboards;
  const { data: dashboardData } = dashboards;
  const dashboardDataToUse = customerId ? customerDashboardData : dashboardData;

  const apiState = useAppSelector((state) => state.api);

  const uniqueDeviceProfileIds = useMemo(() => {
    if (!dashboardDataToUse?.data) return [];
    return Array.from(
      new Set(
        dashboardDataToUse.data
          .map((dashboard) => dashboard.config?.filters.deviceProfileId)
          .filter((id): id is string => id !== null),
      ),
    );
  }, [dashboardDataToUse]);

  const deviceProfileMap = useMemo(() => {
    const map = new Map<string, DeviceProfileInfo>();
    uniqueDeviceProfileIds.forEach((deviceProfileId) => {
      const deviceProfileResult = deviceProfilesApi.endpoints.getDeviceProfileInfo.select(deviceProfileId)({
        api: apiState,
      });

      if (deviceProfileResult.data) {
        map.set(deviceProfileId, deviceProfileResult.data);
      } else if (deviceProfileResult.error) {
        // Handle error cases (like 403) by providing fallback device profile data
        const errorStatus = (deviceProfileResult.error as any)?.status;
        if (errorStatus === 403) {
          // For 403 errors, provide fallback data to prevent UI from breaking
          map.set(deviceProfileId, {
            id: deviceProfileId,
            name: '####',
            description: null,
            isDefault: false,
            tenantId: 'unknown',
            profileData: null,
          });
        } else {
          // For other errors, provide generic fallback
          map.set(deviceProfileId, {
            id: deviceProfileId,
            name: '####',
            description: null,
            isDefault: false,
            tenantId: 'unknown',
            profileData: null,
          });
        }
      }
    });
    return map;
  }, [uniqueDeviceProfileIds, apiState]);

  const dashboardsWithProfiles = useMemo(() => {
    if (!dashboardDataToUse) return undefined;

    return {
      ...dashboardDataToUse,
      data: dashboardDataToUse.data.map((dashboard) => ({
        ...dashboard,
        deviceProfile: dashboard.config?.filters.deviceProfileId
          ? deviceProfileMap.get(dashboard.config.filters.deviceProfileId)
          : undefined,
      })) as DashboardWithDeviceProfile[],
    };
  }, [dashboardDataToUse, deviceProfileMap]);

  return {
    ...dashboards,
    data: dashboardsWithProfiles,
  };
};
