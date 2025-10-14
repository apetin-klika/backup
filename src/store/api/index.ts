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
  useGetUsersForDropdownQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} from './userApi';
export {
  devicesApi,
  useGetDevicesQuery,
  useLazyGetDevicesQuery,
  useGetDevicesWithDeviceProfilesQuery,
  useLazyGetDevicesWithDeviceProfilesQuery,
  useGetDevicesForDropdownQuery,
  useGetDeviceByIdQuery,
  useSaveDeviceMutation,
  useUpdateDeviceMutation,
  useUpdateDeviceAlertSettingsMutation,
  useDeleteDeviceMutation,
  useAssignDeviceToCustomerMutation,
  useUnassignDeviceFromCustomerMutation,
  useExportDevicesMutation,
  useDevicesWithCustomers,
  type DeviceWithCustomer,
  type DevicesListResult,
  type ExportDevicesRequest,
  type ExportDevicesResponse,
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
  useGetCustomersForDropdownQuery,
  useLazyGetCustomersForDropdownQuery,
  useGetCustomerConfigQuery,
  useLazyGetCustomerConfigQuery,
  useSetCustomerConfigMutation,
  type CustomerShortInfo,
  type CustomerConfig,
  type DataForwarding,
  type SetCustomerConfigRequest,
} from './customersApi';
export {
  deviceProfilesApi,
  useGetDeviceProfileInfoQuery,
  useGetDeviceProfileInfosQuery,
  useLazyGetDeviceProfileInfoQuery,
  useLazyGetDeviceProfileInfosQuery,
  useGetDeviceProfilesForDropdownQuery,
  useLazyGetDeviceProfilesForDropdownQuery,
  type DeviceProfileInfo,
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
  useGetTenantsForDropdownQuery,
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
  useGetAttributesForDeviceQuery,
  useGetDeviceSnapshot,
  useSaveDeviceAttributesMutation,
  useDeleteDeviceAttributesMutation,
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
