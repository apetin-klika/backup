import type { Dashboard } from '../../types';
import type { SaveDashboardRequest } from '../../types/dashboard';
import { baseApi } from './baseApi';

interface DashboardsListResponse {
  data: Dashboard[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

export const dashboardsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createDashboard: builder.mutation<Dashboard, SaveDashboardRequest>({
      query: (dashboard) => ({
        url: '/dashboard',
        method: 'POST',
        body: dashboard,
      }),
      invalidatesTags: ['Dashboard'],
    }),
    updateDashboard: builder.mutation<Dashboard, { id: string; dashboard: SaveDashboardRequest }>({
      query: ({ id, dashboard }) => ({
        url: `/dashboard/${id}`,
        method: 'PUT',
        body: dashboard,
      }),
      invalidatesTags: ['Dashboard'],
    }),
    deleteDashboard: builder.mutation<void, string>({
      query: (dashboardId) => ({
        url: `/dashboard/${dashboardId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Dashboard'],
    }),
    getDashboardById: builder.query<Dashboard, string>({
      query: (id) => ({
        url: `/dashboard/${id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, id) => [{ type: 'Dashboard', id }],
    }),
    getDashboards: builder.query<DashboardsListResponse, void>({
      query: () => `/dashboard`,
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
