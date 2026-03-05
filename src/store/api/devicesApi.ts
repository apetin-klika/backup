import { useEffect, useMemo, useState } from 'react';
import { baseApi } from './baseApi';
import type {
  Device,
  DeviceConfiguration,
  LWCDeviceConfiguration,
  HWWSDeviceConfiguration,
  DeviceRelation,
  SaveDeviceRelationRequest,
} from '../../types/device';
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
  type: string | null; // Device type: AWARE, ALERT2, LWC, HWWS
  createdTime: number; // timestamp in milliseconds
  data?: DeviceConfiguration; // Type-specific configuration data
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
  sortBy?: 'name' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

// Save device request interface - exported for use in modals
export interface SaveDeviceRequest {
  id?: string;
  name: string;
  label?: string | null;
  type?: string | null; // Device type: AWARE, ALERT2, LWC, HWWS
  deviceProfileId?: string;
  customerId?: string | null;
  additionalInfo?: string | null;
  imageSchedule?: { enabled: boolean; schedule: Partial<Record<string, string[]>> } | null;
  data?: Partial<DeviceConfiguration>; // Type-specific configuration data
}

// Type for update operations - id is required
export type UpdateDeviceRequest = SaveDeviceRequest & { id: string };

// Type exports for use in modals
export type { LWCDeviceConfiguration as LWCDeviceConfiguration, HWWSDeviceConfiguration as HWWSDeviceConfiguration };

export type SirenCommandParam =
  | '*_WAIL_'
  | '*_VOICE'
  | '*Q_TEST'
  | '*DISARM'
  | '*CANCEL'
  | '*REPORT'
  | '*RESET_'
  | '*_ARM__'
  | '*P_WAIL'
  | '*A_WAIL'
  | '*STEADY'
  | '*P_STDY'
  | '*A_STDY'
  | '*_AUX__'
  | '*Q_TEST'
  | '*ZONEA_'
  | '*ZONEB_'
  | '*ZONEC_'
  | '*ZONED_'
  | '*MSG_A_'
  | '*MSG_B_'
  | '*MSG_C_'
  | '*MSG_D_'
  | '*MSG_E_'
  | '*MSG_F_'
  | '*MSG_G_'
  | '*MSG_H_'
  | '*MSG_I_'
  | '*MSG_J_'
  | '*MSG_K_'
  | '*MSG_L_'
  | '*MSG_M_'
  | '*MSG_N_'
  | '*MSG_O_'
  | '*MSG_P_'
  | '*LOWPWR'
  | `*CODE${number}`;

export interface SirenCommand {
  type: 'HWWS';
  params: {
    command: SirenCommandParam;
  };
}

export type LightCommandParam = 'setRelay' | 'getRelays';

export interface LightCommand {
  type: 'LWC';
  params: {
    type: LightCommandParam;
    params: Partial<{
      'USW-Rel1': number;
      'USW-Rel2': number;
    }>;
  };
}

type CreateDeviceCommand = SirenCommand | LightCommand;

// Enhanced device type with customer and device profile data joined
export interface DeviceWithCustomer extends Device {
  customer?: CustomerShortInfo;
  deviceProfile?: DeviceProfileInfo;
}

// Simple device interface for dropdown lists
export interface DeviceDropdownItem {
  id: string;
  name: string;
  label: string | null;
  type: string | null;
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
    data: apiDevice.data ?? null,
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
        if (params.sortBy) {
          searchParams.append('sortBy', params.sortBy);
        }
        if (params.sortOrder) {
          searchParams.append('sortOrder', params.sortOrder);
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
        if (params.sortBy) {
          searchParams.append('sortBy', params.sortBy);
        }
        if (params.sortOrder) {
          searchParams.append('sortOrder', params.sortOrder);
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
    getDevicesForDropdown: builder.query<DeviceDropdownItem[], { customerId?: string | null } | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params && params.customerId !== undefined) {
          // Pass customerId filter (null means unassigned devices)
          searchParams.set('customerId', params.customerId ?? '');
        }
        const queryString = searchParams.toString();
        return `/devices/list${queryString ? `?${queryString}` : ''}`;
      },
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

    // Batch update devices
    batchUpdateDevices: builder.mutation<{ updatedCount: string }, { ids: string[]; public: boolean }>({
      query: ({ ids, public: isPublic }) => ({
        url: '/devices/batch',
        method: 'POST',
        body: { ids, public: isPublic },
      }),
      invalidatesTags: ['Device'],
    }),
    sendCommand: builder.mutation<void, { deviceId: string } & CreateDeviceCommand>({
      query: ({ deviceId, ...command }) => ({
        url: `/device/${deviceId}/command`,
        method: 'POST',
        body: command,
      }),
      invalidatesTags: ['Device'],
    }),

    // Get device relations (triggers or triggered by)
    getDeviceRelations: builder.query<DeviceRelation[], string>({
      query: (deviceId) => `/device/${deviceId}/relations`,
      providesTags: (_result, _error, deviceId) => [{ type: 'Device', id: `${deviceId}-relations` }, 'Device'],
    }),

    // Save device relations (set trigger devices for a Siren/Light)
    saveDeviceRelations: builder.mutation<
      DeviceRelation[],
      { deviceId: string; relations: SaveDeviceRelationRequest[] }
    >({
      query: ({ deviceId, relations }) => ({
        url: `/device/${deviceId}/relations`,
        method: 'POST',
        body: { relations },
      }),
      invalidatesTags: (_result, _error, { deviceId }) => [{ type: 'Device', id: `${deviceId}-relations` }, 'Device'],
    }),

    // Delete all device relations
    deleteDeviceRelations: builder.mutation<void, string>({
      query: (deviceId) => ({
        url: `/device/${deviceId}/relations`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, deviceId) => [{ type: 'Device', id: `${deviceId}-relations` }, 'Device'],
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
  useBatchUpdateDevicesMutation,
  useSendCommandMutation,
  useGetDeviceRelationsQuery,
  useLazyGetDeviceRelationsQuery,
  useSaveDeviceRelationsMutation,
  useDeleteDeviceRelationsMutation,
} = devicesApi;

// Custom hook to get devices with customer and device profile information
export const useDevicesWithCustomers = (params?: {
  page?: number;
  limit?: number;
  textSearch?: string;
  type?: string;
  customerId?: string | null;
  sortBy?: 'name' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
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

interface UseGetDevicesParams {
  skip?: boolean;
  deviceProfileId?: string;
  type?: string;
  customerIds?: string[];
}

const DEVICES_PAGE_SIZE = 10;

export const useGetDevices = ({ skip, deviceProfileId, type, customerIds }: UseGetDevicesParams) => {
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<Device[] | undefined>(undefined);
  const [fetchDevices, { data: devicesData }] = devicesApi.useLazyGetDevicesQuery();

  const [dataLoading, setDataLoading] = useState(false);

  const assignedCustomerIds = useMemo(() => customerIds ?? [], [customerIds]);

  useEffect(() => {
    if (skip) return;
    setDataLoading(true);
    fetchDevices(
      {
        page,
        limit: DEVICES_PAGE_SIZE,
        deviceProfileId,
        type,
        customerIds: assignedCustomerIds,
      },
      true,
    );
  }, [assignedCustomerIds, deviceProfileId, type, fetchDevices, page, skip]);

  useEffect(() => {
    if (devicesData) {
      setData((prev) => [...(prev || []), ...(devicesData?.devices || [])]);
      if (devicesData.hasNext) {
        setPage((prev) => prev + 1);
      } else {
        setDataLoading(false);
      }
    }
  }, [devicesData]);

  return {
    data,
    isLoading: dataLoading,
  };
};
