import { useMemo } from 'react';
import { baseApi } from './baseApi';
import type { Device } from '../../types/device';
import { customersApi, type CustomerShortInfo } from './customersApi';
import { deviceProfilesApi, type DeviceProfileInfo } from './deviceProfilesInfoApi';
import { useRoleUtils } from '../../hooks/useRole';

// API response interfaces based on backend mappers
interface MappedDevice {
  id: string;
  additionalInfo: string | null;
  alarmSettings: { enabled: boolean; usersList: string[] } | null;
  config?: Record<string, unknown>;
  customerId: string | null;
  deviceProfileId: string;
  imageSchedule: { enabled: boolean; schedule: Record<string, string[]> } | null;
  label: string | null;
  name: string;
  public: boolean;
  tenantId: string;
  type: string | null;
  createdTime: number; // timestamp in milliseconds
}

interface PageDataResponse {
  data: MappedDevice[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

// Query parameters for devices
interface GetDevicesParams {
  page?: number;
  limit?: number;
  textSearch?: string;
  type?: string;
  deviceProfileId?: string;
  customerIds?: string[];
  tenantId?: string;
}

// Save device request interface
interface SaveDeviceRequest {
  id?: string;
  name: string;
  label?: string | null;
  type?: string | null;
  deviceProfileId?: string;
  customerId?: string | null;
  additionalInfo?: string | null;
  imageSchedule?: { enabled: boolean; schedule: Partial<Record<string, string[]>> } | null;
}

// Enhanced device type with customer and device profile data joined
export interface DeviceWithCustomer extends Device {
  customer?: CustomerShortInfo;
  deviceProfile?: DeviceProfileInfo;
}

// Simple device interface for dropdown lists
interface DeviceDropdownItem {
  id: string;
  name: string;
}

// Export devices request interface
export interface ExportDevicesRequest {
  deviceIds: string[];
  dateRange: {
    start: Date;
    end: Date;
  };
  fields: string[];
}

// Export devices response interface (dummy for now)
export interface ExportDevicesResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message: string;
}

// Result type for devices list with hydrated customer data
export interface DevicesListResult {
  devices: DeviceWithCustomer[];
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// Transform function to convert API response to frontend Device type
function transformDevice(apiDevice: MappedDevice): Device {
  return {
    id: apiDevice.id,
    additionalInfo: apiDevice.additionalInfo,
    alarmSettings: apiDevice.alarmSettings,
    createdTime: {
      seconds: Math.floor(apiDevice.createdTime / 1000),
      nanoseconds: (apiDevice.createdTime % 1000) * 1000000,
    },
    customerId: apiDevice.customerId,
    deviceProfileId: apiDevice.deviceProfileId,
    imageSchedule: apiDevice.imageSchedule,
    label: apiDevice.label,
    name: apiDevice.name,
    public: apiDevice.public,
    searchText: null, // Not provided by API, will be null
    tenantId: apiDevice.tenantId,
    type: apiDevice.type,
    updatedTime: {
      seconds: Math.floor(apiDevice.createdTime / 1000), // Using createdTime as updatedTime since API doesn't provide it
      nanoseconds: (apiDevice.createdTime % 1000) * 1000000,
    },
  };
}

// Devices API endpoints
export const devicesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get devices with pagination and filtering (without device profile hydration)
    getDevices: builder.query<
      { devices: Device[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetDevicesParams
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
        if (params.type) {
          searchParams.append('type', params.type);
        }
        if (params.deviceProfileId) {
          searchParams.append('deviceProfileId', params.deviceProfileId);
        }
        if (params.customerIds !== undefined && params.customerIds.length > 0) {
          searchParams.append('customerIds', params.customerIds.join(','));
        }
        if (params.tenantId) {
          searchParams.append('tenantId', params.tenantId);
        }

        return `/devices?${searchParams.toString()}`;
      },
      providesTags: ['Device'],
      transformResponse: (response: PageDataResponse) => {
        return {
          devices: response.data.map(transformDevice),
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get devices with pagination and filtering (WITH device profile hydration)
    getDevicesWithDeviceProfiles: builder.query<
      { devices: Device[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetDevicesParams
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
        if (params.type) {
          searchParams.append('type', params.type);
        }
        if (params.deviceProfileId) {
          searchParams.append('deviceProfileId', params.deviceProfileId);
        }
        if (params.customerIds !== undefined && params.customerIds.length > 0) {
          searchParams.append('customerIds', params.customerIds.join(','));
        }
        if (params.tenantId) {
          searchParams.append('tenantId', params.tenantId);
        }

        return `/devices?${searchParams.toString()}`;
      },
      providesTags: ['Device'],
      transformResponse: (response: PageDataResponse) => {
        return {
          devices: response.data.map(transformDevice),
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get simple list of devices for dropdown population
    getDevicesForDropdown: builder.query<DeviceDropdownItem[], void>({
      query: () => '/devices/list',
      providesTags: ['Device'],
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to devices list - user may not have appropriate permissions');
        }
        return response;
      },
    }),

    // Get device by ID
    getDeviceById: builder.query<Device, string>({
      query: (deviceId) => `/device/${deviceId}`,
      providesTags: (_result, _error, deviceId) => [{ type: 'Device', id: deviceId }],
      transformResponse: (response: MappedDevice) => transformDevice(response),
    }),

    // Save device (create)
    saveDevice: builder.mutation<Device, SaveDeviceRequest>({
      query: (device) => ({
        url: '/device',
        method: 'POST',
        body: device,
      }),
      invalidatesTags: ['Device'],
      transformResponse: (response: MappedDevice) => transformDevice(response),
    }),

    // Update device
    updateDevice: builder.mutation<Device, { id: string } & SaveDeviceRequest>({
      query: ({ id, ...device }) => ({
        url: `/device/${id}`,
        method: 'PUT',
        body: device,
      }),
      invalidatesTags: ['Device'],
      transformResponse: (response: MappedDevice) => transformDevice(response),
    }),

    // Update device alert settings
    updateDeviceAlertSettings: builder.mutation<
      Device,
      { deviceId: string; alarmSettings: { enabled: boolean; usersList: string[] } }
    >({
      query: ({ deviceId, alarmSettings }) => ({
        url: `/device/${deviceId}`,
        method: 'PUT',
        body: { alarmSettings },
      }),
      invalidatesTags: ['Device'],
      transformResponse: (response: MappedDevice) => transformDevice(response),
    }),

    // Delete device
    deleteDevice: builder.mutation<void, string>({
      query: (deviceId) => ({
        url: `/device/${deviceId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Device'],
    }),

    // Assign device to customer
    assignDeviceToCustomer: builder.mutation<Device, { customerId: string; deviceId: string }>({
      query: ({ customerId, deviceId }) => ({
        url: `/customer/${customerId}/device/${deviceId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Device', 'Customer'],
      transformResponse: (response: MappedDevice) => transformDevice(response),
    }),

    // Unassign device from customer
    unassignDeviceFromCustomer: builder.mutation<Device, string>({
      query: (deviceId) => ({
        url: `/customer/device/${deviceId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Device', 'Customer'],
      transformResponse: (response: MappedDevice) => transformDevice(response),
    }),

    // Export devices data (DUMMY IMPLEMENTATION - Backend endpoint not yet available)
    exportDevices: builder.mutation<ExportDevicesResponse, ExportDevicesRequest>({
      queryFn: async (request) => {
        // Simulate API call delay
        await new Promise((resolve) => setTimeout(resolve, 500));
        
        // Log the export request for debugging
        console.log('[DUMMY API] Export Devices Request:', {
          deviceIds: request.deviceIds,
          dateRange: {
            start: request.dateRange.start.toISOString(),
            end: request.dateRange.end.toISOString(),
          },
          fields: request.fields,
          fieldCount: request.fields.length,
        });

        // Return dummy success response
        const dummyResponse: ExportDevicesResponse = {
          jobId: `export-job-${Date.now()}`,
          status: 'pending',
          message: 'Export job has been scheduled successfully',
        };

        return { data: dummyResponse };
      },
      // No cache invalidation needed for export operation
    }),
  }),
  overrideExisting: false,
});

// Export hooks for usage in functional components
export const {
  useGetDevicesQuery,
  useLazyGetDevicesQuery,
  useGetDevicesWithDeviceProfilesQuery,
  useLazyGetDevicesWithDeviceProfilesQuery,
  useGetDevicesForDropdownQuery,
  useGetDeviceByIdQuery,
  useLazyGetDeviceByIdQuery,
  useSaveDeviceMutation,
  useUpdateDeviceMutation,
  useUpdateDeviceAlertSettingsMutation,
  useDeleteDeviceMutation,
  useAssignDeviceToCustomerMutation,
  useUnassignDeviceFromCustomerMutation,
  useExportDevicesMutation,
} = devicesApi;

// Custom hook to get devices with customer and device profile information
export const useDevicesWithCustomers = (params?: {
  page?: number;
  limit?: number;
  textSearch?: string;
  type?: string;
  customerId?: string | null;
}) => {
  // Convert customerId to customerIds array for the API query
  const queryParams = useMemo(() => {
    if (!params) return {};
    
    const { customerId, ...restParams } = params;
    
    const customerIds = customerId === null ? [] : customerId ? [customerId] : undefined;
    
    return { ...restParams, customerIds };
  }, [params]);

  const devicesResult = useGetDevicesWithDeviceProfilesQuery(queryParams);
  const { data: devicesData } = devicesResult;

  // Get user role to determine if we should fetch lookup data
  // Only TENANT_ADMIN should fetch customers and device profiles
  const { isTenantAdmin } = useRoleUtils();
  const shouldFetchLookupData = isTenantAdmin();

  // Fetch all customers and device profiles for dropdown/lookup - ONLY for TENANT_ADMIN
  const { data: allCustomers } = customersApi.endpoints.getCustomersForDropdown.useQuery(undefined, {
    skip: !shouldFetchLookupData,
  });
  const { data: allDeviceProfiles } = deviceProfilesApi.endpoints.getDeviceProfilesForDropdown.useQuery(undefined, {
    skip: !shouldFetchLookupData,
  });

  // Create customer map from dropdown data
  const customerMap = useMemo(() => {
    const map = new Map<string, CustomerShortInfo>();
    
    if (allCustomers) {
      allCustomers.forEach((customer) => {
        map.set(customer.id, {
          id: customer.id,
          title: customer.title,
          tenantId: 'unknown', // Dropdown doesn't include tenantId, but it's not critical for display
        });
      });
    }
    
    return map;
  }, [allCustomers]);

  // Create device profile map from dropdown data
  const deviceProfileMap = useMemo(() => {
    const map = new Map<string, DeviceProfileInfo>();
    
    if (allDeviceProfiles) {
      allDeviceProfiles.forEach((profile) => {
        map.set(profile.id, {
          id: profile.id,
          name: profile.name,
          description: null, // Dropdown doesn't include description
          isDefault: false, // Dropdown doesn't include isDefault
          tenantId: 'unknown', // Dropdown doesn't include tenantId
          profileData: null, // Dropdown doesn't include full profileData
        });
      });
    }
    
    return map;
  }, [allDeviceProfiles]);

  // Merge devices with customer and device profile data
  const devicesWithCustomers = useMemo(() => {
    if (!devicesData) return undefined;

    return {
      ...devicesData,
      devices: devicesData.devices.map((device) => ({
        ...device,
        customer: device.customerId ? customerMap.get(device.customerId) : undefined,
        deviceProfile: device.deviceProfileId ? deviceProfileMap.get(device.deviceProfileId) : undefined,
      })) as DeviceWithCustomer[],
    };
  }, [devicesData, customerMap, deviceProfileMap]);

  return {
    ...devicesResult,
    data: devicesWithCustomers,
  };
};
