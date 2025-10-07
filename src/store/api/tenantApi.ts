import { baseApi } from './baseApi';
import type { CustomerShortInfo } from './customersApi';
import type { Tenant } from '../../types/tenant';

// Query parameters for tenant customers
interface GetTenantCustomersParams {
  customerTitle?: string;
  page?: number;
  limit?: number;
}

// Response interface for tenant customers (based on backend mapping)
interface TenantCustomerResponse {
  id: string;
  title: string;
  tenantId: string;
  createdTime: string;
  updatedTime: string;
}

// API response interface for tenant (from backend)
interface MappedTenant {
  id: string;
  title: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  address2: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  region: string | null;
  additionalInfo: string | null;
  createdTime: string; // ISO string timestamp
  updatedTime: string; // ISO string timestamp
}

// Tenants list response with pagination
interface TenantsListResponse {
  data: MappedTenant[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

// Query parameters for tenants list
interface GetTenantsParams {
  textSearch?: string;
  limit?: number;
  page?: number;
}


// Simple tenant interface for dropdown lists
interface TenantDropdownItem {
  id: string;
  name: string;
  title: string;
}

// Save tenant request interface
interface SaveTenantRequest {
  id?: string;
  title?: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  address2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  region?: string;
  additionalInfo?: string;
}

// Transform function to convert API response to frontend Tenant type
function transformTenant(apiTenant: MappedTenant): Tenant {
  // Convert ISO string timestamps to milliseconds, then to our timestamp format
  const createdTimeMs = new Date(apiTenant.createdTime).getTime();
  const updatedTimeMs = new Date(apiTenant.updatedTime).getTime();

  return {
    id: apiTenant.id,
    title: apiTenant.title || '',
    name: apiTenant.name || '',
    email: apiTenant.email || '',
    phone: apiTenant.phone || '',
    address: apiTenant.address || '',
    address2: apiTenant.address2 || '',
    city: apiTenant.city || '',
    state: apiTenant.state || '',
    zip: apiTenant.zip || '',
    country: apiTenant.country || '',
    region: apiTenant.region || '',
    additionalInfo: apiTenant.additionalInfo || '',
    searchText: `${apiTenant.title || ''} ${apiTenant.name || ''} ${apiTenant.email || ''} ${apiTenant.city || ''} ${
      apiTenant.state || ''
    } ${apiTenant.country || ''}`.toLowerCase(),
    createdTime: {
      seconds: Math.floor(createdTimeMs / 1000),
      nanoseconds: (createdTimeMs % 1000) * 1000000,
    },
    updatedTime: {
      seconds: Math.floor(updatedTimeMs / 1000),
      nanoseconds: (updatedTimeMs % 1000) * 1000000,
    },
  };
}

// Tenant API endpoints
export const tenantApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get list of tenants with pagination and filtering (for SYS_ADMIN)
    getTenants: builder.query<
      { tenants: Tenant[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetTenantsParams
    >({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();

        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }

        return `/tenants?${searchParams.toString()}`;
      },
      providesTags: ['Tenant'],
      transformResponse: (response: TenantsListResponse) => {
        return {
          tenants: response.data.map(transformTenant),
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to tenants list - user may not have SYS_ADMIN role');
        }
        return response;
      },
    }),

    // Get simple list of tenants for dropdown population
    getTenantsForDropdown: builder.query<TenantDropdownItem[], void>({
      query: () => '/tenants/list',
      providesTags: ['Tenant'],
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to tenants list - user may not have SYS_ADMIN role');
        }
        return response;
      },
    }),

    // Get tenant by ID
    getTenantById: builder.query<Tenant, string>({
      query: (tenantId) => `/tenant/${tenantId}`,
      providesTags: (_result, _error, tenantId) => [{ type: 'Tenant', id: tenantId }],
      transformResponse: (response: MappedTenant) => transformTenant(response),
    }),

    // Get customers for the current tenant (for TENANT_ADMIN)
    getTenantCustomers: builder.query<CustomerShortInfo[], GetTenantCustomersParams>({
      query: (params) => {
        const searchParams = new URLSearchParams();

        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        return `/tenant/customers?${searchParams.toString()}`;
      },
      providesTags: ['Customer'],
      transformResponse: (response: TenantCustomerResponse[]): CustomerShortInfo[] => {
        return response.map((customer) => ({
          id: customer.id,
          title: customer.title,
          tenantId: customer.tenantId,
        }));
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to tenant customers - user may not have TENANT_ADMIN role');
        }
        return response;
      },
    }),

    // Save tenant (create or update)
    saveTenant: builder.mutation<Tenant, SaveTenantRequest>({
      query: (tenant) => ({
        url: '/tenant',
        method: 'POST',
        body: tenant,
      }),
      invalidatesTags: ['Tenant'],
      transformResponse: (response: MappedTenant) => transformTenant(response),
    }),

    // Update tenant
    updateTenant: builder.mutation<Tenant, { id: string } & SaveTenantRequest>({
      query: ({ id, ...tenant }) => ({
        url: `/tenant/${id}`,
        method: 'PUT',
        body: tenant,
      }),
      invalidatesTags: ['Tenant'],
      transformResponse: (response: MappedTenant) => transformTenant(response),
    }),

    // Delete tenant
    deleteTenant: builder.mutation<void, string>({
      query: (tenantId) => ({
        url: `/tenant/${tenantId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Tenant'],
    }),
  }),
  overrideExisting: false,
});

// Export hooks for usage in functional components
export const {
  useGetTenantsQuery,
  useLazyGetTenantsQuery,
  useGetTenantsForDropdownQuery,
  useGetTenantByIdQuery,
  useGetTenantCustomersQuery,
  useLazyGetTenantCustomersQuery,
  useSaveTenantMutation,
  useUpdateTenantMutation,
  useDeleteTenantMutation,
} = tenantApi;
