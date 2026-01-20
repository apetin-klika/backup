import { baseApi } from './baseApi';
import type { Customer } from '../../types/customer';
import type { Dashboard } from '../../types';
import { deviceProfilesApi } from './deviceProfilesInfoApi';

export interface CustomerShortInfo {
  id: string;
  title: string;
  tenantId: string;
}

// Simple customer interface for dropdown lists
interface CustomerDropdownItem {
  id: string;
  title: string;
}

interface GetCustomersParams {
  page?: number;
  limit?: number;
  textSearch?: string;
}

interface SaveCustomerRequest {
  id?: string;
  title?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  address2?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
  additionalInfo?: string | null;
}

interface CustomersListResponse {
  data: Customer[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

// Data forwarding types based on backend schema
interface MQTTCredentials {
  type: 'Anonymous' | 'Basic' | 'PEM';
  username?: string;
  password?: string;
  caCert?: string;
  caCertFileName?: string;
  cert?: string;
  certFileName?: string;
  privateKey?: string;
  privateKeyFileName?: string;
}

interface TCPForwardingConfig {
  type: 'TCP';
  hosts: string[];
  ports: number[];
}

interface MQTTForwardingConfig {
  type: 'MQTT';
  clientId: string;
  host: string;
  topicPattern: string;
  port: number;
  ssl: boolean;
  credentials?: MQTTCredentials;
}

type ForwardingConfig = TCPForwardingConfig | MQTTForwardingConfig;

export interface DataForwarding {
  enabled: boolean;
  config: ForwardingConfig | Record<string, never>;
}

export interface CustomerConfig {
  dataForwarding: DataForwarding;
}

// API response wrapper - backend returns { config: { dataForwarding: {...} } }
interface CustomerConfigResponse {
  config: CustomerConfig;
}

export interface SetCustomerConfigRequest {
  customerId: string;
  dataForwarding: DataForwarding;
}

interface GetCustomerDashboardsParams {
  page?: number;
  limit?: number;
  textSearch?: string;
}

interface CustomerDashboardsListResponse {
  data: Dashboard[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

export const customersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get customers with pagination and filtering
    getCustomers: builder.query<
      { customers: Customer[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetCustomersParams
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

        return `/customers?${searchParams.toString()}`;
      },
      providesTags: ['Customer'],
      transformResponse: (response: CustomersListResponse) => {
        return {
          customers: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get simple list of customers for dropdown population
    getCustomersForDropdown: builder.query<CustomerDropdownItem[], void>({
      query: () => '/customers/list',
      providesTags: ['Customer'],
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to customers list - user may not have appropriate permissions');
        }
        return response;
      },
    }),

    // Get customer short info by ID
    getCustomerShortInfo: builder.query<CustomerShortInfo, string>({
      query: (customerId) => `/customer/${customerId}/shortInfo`,
      providesTags: (_result, _error, customerId) => [{ type: 'Customer', id: customerId }],
      // Transform error response to handle 403 gracefully
      transformErrorResponse: (response: { status: number; data?: unknown }, _meta, arg) => {
        if (response.status === 403) {
          console.warn(`Customer ${arg} access denied - using fallback data`);
          // Return a structured error that won't cause retries
          return {
            status: 403,
            data: { message: 'Access forbidden to this customer' },
            meta: { cached: true }, // Mark as cached to prevent retries
          };
        }
        return response;
      },
    }),

    // Save customer (create)
    saveCustomer: builder.mutation<Customer, SaveCustomerRequest>({
      query: (customer) => ({
        url: '/customer',
        method: 'POST',
        body: customer,
      }),
      invalidatesTags: ['Customer'],
    }),

    // Update customer
    updateCustomer: builder.mutation<Customer, { id: string } & SaveCustomerRequest>({
      query: ({ id, ...customer }) => ({
        url: `/customer/${id}`,
        method: 'PUT',
        body: customer,
      }),
      invalidatesTags: ['Customer'],
    }),

    deleteCustomer: builder.mutation<void, string>({
      query: (customerId) => ({
        url: `/customer/${customerId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Customer'],
    }),

    // Get customer configuration (data forwarding settings)
    getCustomerConfig: builder.query<CustomerConfig, string>({
      query: (customerId) => `/customer/${customerId}/config`,
      providesTags: (_result, _error, customerId) => [{ type: 'Customer', id: `${customerId}-config` }],
      transformResponse: (response: CustomerConfigResponse) => {
        // Backend returns { config: { dataForwarding: {...} } }
        // Extract the inner config object
        return response.config;
      },
    }),

    getCustomerDashboards: builder.query<
      CustomerDashboardsListResponse,
      { customerId: string } & GetCustomerDashboardsParams
    >({
      query: ({ customerId, ...params }) => ({
        url: `/customer/${customerId}/dashboards`,
        method: 'GET',
        params,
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
      providesTags: (_result, _error, params) => [{ type: 'Customer', id: `${params.customerId}-dashboard` }],
    }),

    // Set customer configuration (data forwarding settings)
    setCustomerConfig: builder.mutation<CustomerConfig, SetCustomerConfigRequest>({
      query: ({ customerId, dataForwarding }) => ({
        url: `/customer/${customerId}/config/forwarding`,
        method: 'POST',
        body: dataForwarding,
      }),
      invalidatesTags: (_result, _error, { customerId }) => [{ type: 'Customer', id: `${customerId}-config` }],
    }),

    // Make customer devices public or private
    makeCustomerDevicesPublic: builder.mutation<{ updatedCount: string }, { customerId: string; public: boolean }>({
      query: ({ customerId, public: isPublic }) => ({
        url: `/customer/${customerId}/devices/public`,
        method: 'POST',
        body: { public: isPublic },
      }),
      invalidatesTags: ['Device', 'Customer'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCustomersQuery,
  useLazyGetCustomersQuery,
  useGetCustomersForDropdownQuery,
  useLazyGetCustomersForDropdownQuery,
  useGetCustomerShortInfoQuery,
  useLazyGetCustomerShortInfoQuery,
  useSaveCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
  useGetCustomerConfigQuery,
  useLazyGetCustomerConfigQuery,
  useSetCustomerConfigMutation,
  useGetCustomerDashboardsQuery,
  useMakeCustomerDevicesPublicMutation,
} = customersApi;
