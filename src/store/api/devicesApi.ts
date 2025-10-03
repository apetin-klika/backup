import { useMemo } from 'react';
import { baseApi } from './baseApi';
import type { Device } from '../../types/device';
import { customersApi, type CustomerShortInfo } from './customersApi';
import { deviceProfilesApi, type DeviceProfileInfo } from './deviceProfilesInfoApi';
import { useAppSelector } from '../index';

export type Days = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type DeviceImageSchedule = {
  enabled: boolean;
  schedule: Partial<Record<Days, string[]>>;
} | null;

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
  imageSchedule?: DeviceImageSchedule;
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
  customerId?: string | null;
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
    imageSchedule: apiDevice.imageSchedule,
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
        if (params.customerId !== undefined) {
          if (params.customerId === null) {
            searchParams.append('customerIds', 'null');
          } else {
            searchParams.append('customerIds', params.customerId);
          }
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
      // Only trigger customer info lookups (no device profiles)
      async onQueryStarted(_params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;

          // Extract unique customer IDs from the devices
          const uniqueCustomerIds = new Set(
            data.devices.map((device) => device.customerId).filter((id): id is string => id !== null),
          );

          // Trigger customer short info queries for each unique customer ID
          uniqueCustomerIds.forEach((customerId) => {
            dispatch(
              customersApi.endpoints.getCustomerShortInfo.initiate(customerId, {
                forceRefetch: false, // Use cache if available
                subscribe: false, // Don't subscribe to prevent automatic retries
              }),
            );
          });
        } catch (error) {
          // Query failed, no need to fetch customer data
        }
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
        if (params.customerId !== undefined) {
          if (params.customerId === null) {
            searchParams.append('customerIds', 'null');
          } else {
            searchParams.append('customerIds', params.customerId);
          }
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
      // After devices are fetched, trigger parallel customer and device profile lookups for unique IDs
      async onQueryStarted(_params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;

          // Extract unique customer IDs from the devices
          const uniqueCustomerIds = new Set(
            data.devices.map((device) => device.customerId).filter((id): id is string => id !== null),
          );

          // Extract unique device profile IDs from the devices
          const uniqueDeviceProfileIds = new Set(
            data.devices.map((device) => device.deviceProfileId).filter((id): id is string => id !== null),
          );

          // Trigger customer short info queries for each unique customer ID
          uniqueCustomerIds.forEach((customerId) => {
            dispatch(
              customersApi.endpoints.getCustomerShortInfo.initiate(customerId, {
                forceRefetch: false, // Use cache if available
                subscribe: false, // Don't subscribe to prevent automatic retries
              }),
            );
          });

          // Trigger device profile info queries for each unique device profile ID
          uniqueDeviceProfileIds.forEach((deviceProfileId) => {
            dispatch(
              deviceProfilesApi.endpoints.getDeviceProfileInfo.initiate(deviceProfileId, {
                forceRefetch: false, // Use cache if available
                subscribe: false, // Don't subscribe to prevent automatic retries
              }),
            );
          });
        } catch (error) {
          // Query failed, no need to fetch customer or device profile data
        }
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
} = devicesApi;

// Custom hook to get devices with customer and device profile information
export const useDevicesWithCustomers = (params?: {
  page?: number;
  limit?: number;
  textSearch?: string;
  type?: string;
  customerId?: string | null;
}) => {
  const devicesResult = useGetDevicesWithDeviceProfilesQuery(params || {});
  const { data: devicesData } = devicesResult;

  // Use selector to access the RTK Query state
  const apiState = useAppSelector((state) => state.api);

  // Extract unique customer IDs from devices
  const uniqueCustomerIds = useMemo(() => {
    if (!devicesData?.devices) return [];
    return Array.from(
      new Set(devicesData.devices.map((device) => device.customerId).filter((id): id is string => id !== null)),
    );
  }, [devicesData?.devices]);

  // Extract unique device profile IDs from devices
  const uniqueDeviceProfileIds = useMemo(() => {
    if (!devicesData?.devices) return [];
    return Array.from(
      new Set(devicesData.devices.map((device) => device.deviceProfileId).filter((id): id is string => id !== null)),
    );
  }, [devicesData?.devices]);

  // Get customer data from cache
  const customerMap = useMemo(() => {
    const map = new Map<string, CustomerShortInfo>();
    uniqueCustomerIds.forEach((customerId) => {
      const customerResult = customersApi.endpoints.getCustomerShortInfo.select(customerId)({ api: apiState });

      if (customerResult.data) {
        map.set(customerId, customerResult.data);
      } else if (customerResult.error) {
        // Handle error cases (like 403) by providing fallback customer data
        const errorStatus = (customerResult.error as any)?.status;
        if (errorStatus === 403) {
          // For 403 errors, provide fallback data to prevent UI from breaking
          map.set(customerId, {
            id: customerId,
            title: '####',
            tenantId: 'unknown',
          });
        } else {
          // For other errors, provide generic fallback
          map.set(customerId, {
            id: customerId,
            title: '####',
            tenantId: 'unknown',
          });
        }
      }
    });
    return map;
  }, [uniqueCustomerIds, apiState]);

  // Get device profile data from cache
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
