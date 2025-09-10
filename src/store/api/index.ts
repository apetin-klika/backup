// Export base API
export { baseApi } from './baseApi';

// Export all API endpoints
export { 
  userApi, 
  useGetUserProfileQuery, 
  useLazyGetUserProfileQuery, 
  useUpdateUserProfileMutation,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} from './userApi';
export {
  devicesApi,
  useGetDevicesQuery,
  useLazyGetDevicesQuery,
  useGetDeviceByIdQuery,
  useSaveDeviceMutation,
  useUpdateDeviceMutation,
  useDeleteDeviceMutation,
  useAssignDeviceToCustomerMutation,
  useUnassignDeviceFromCustomerMutation,
  useDevicesWithCustomers,
  type DeviceWithCustomer,
  type DevicesListResult,
} from './devicesApi';
export {
  customersApi,
  useGetCustomersQuery,
  useLazyGetCustomersQuery,
  useGetCustomerShortInfoQuery,
  useLazyGetCustomerShortInfoQuery,
  useSaveCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
  type CustomerShortInfo,
} from './customersApi';
export {
  deviceProfilesApi,
  useGetDeviceProfilesQuery,
  useLazyGetDeviceProfilesQuery,
  useGetDeviceProfileInfoQuery,
  useLazyGetDeviceProfileInfoQuery,
  type DeviceProfileInfo,
} from './deviceProfilesApi';
export {
  tenantApi,
  useGetTenantsQuery,
  useLazyGetTenantsQuery,
  useGetTenantByIdQuery,
  useGetTenantCustomersQuery,
  useLazyGetTenantCustomersQuery,
  useSaveTenantMutation,
  useUpdateTenantMutation,
  useDeleteTenantMutation,
  type TenantInfo,
} from './tenantApi';
