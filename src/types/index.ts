// Central exports for all types
export type {
  UserRole,
  AuthUser,
  AuthState,
  LoginCredentials,
  ForgotPasswordCredentials,
  ResetPasswordCredentials,
  CognitoConfig,
  AuthContextType,
} from './auth';
export type { NavigationItem } from './navigation';
export type { Customer } from './customer';
export type { Device } from './device';
export type { Site, SiteCreateRequest, SiteUpdateRequest, SiteFormData } from './site';
export type {
  DeviceProfile,
  DeviceProfileCreateRequest,
  DeviceProfileFormData,
  DeviceProfilesResponse,
} from './deviceProfile';
export type { DeviceCommand, DeviceCommandsResponse, GetDeviceCommandsParams } from './deviceCommand';
export type {
  Alarm,
  AlarmsResponse,
  GetAlarmsParams,
  GetEntityAlarmsParams,
  AlarmSeverity,
  AlarmStatus,
} from './alarm';
export type { Tenant } from './tenant';
export type { Dashboard } from './dashboard';
export type { User } from './user';
export type { AuditLog, GetAuditLogsParams, AuditLogsResponse } from './auditLog';
export { AppError, isFetchBaseQueryError } from './error';
