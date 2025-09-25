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
  useGetDeviceProfileInfoQuery,
  useGetDeviceProfileInfosQuery,
  useLazyGetDeviceProfileInfoQuery,
  useLazyGetDeviceProfileInfosQuery,
  type DeviceProfileInfo,
  // useGetDeviceProfileQuery,
  // useLazyGetDeviceProfileQuery,
  // useSaveDeviceProfileMutation,
  // useUpdateDeviceProfileMutation,
  // useDeleteDeviceProfileMutation,
} from './deviceProfilesInfoApi';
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
export {
  auditLogsApi,
  useGetAuditLogsQuery,
  useLazyGetAuditLogsQuery,
  useGetAuditLogQuery,
  useLazyGetAuditLogQuery,
} from './auditLogsApi';
export {
  deviceCommandsApi,
  useSendDeviceCommandMutation,
  useGetDeviceCommandsQuery,
  useLazyGetDeviceCommandsQuery,
} from './deviceCommandsApi';
export {
  telemetryApi,
  useGetLatestTelemetryForDevicesQuery,
  useLazyGetLatestTelemetryForDevicesQuery,
  useGetLatestTelemetryForDeviceQuery,
  useGetDeviceSnapshot,
} from './telemetryApi';
export {
  alarmsApi,
  useGetAlarmsQuery,
  useLazyGetAlarmsQuery,
  useGetEntityAlarmsQuery,
  useLazyGetEntityAlarmsQuery,
  useGetAlarmQuery,
  useLazyGetAlarmQuery,
  useAcknowledgeAlarmMutation,
  useClearAlarmMutation,
  useDeleteAlarmMutation,
} from './alarmsApi';
