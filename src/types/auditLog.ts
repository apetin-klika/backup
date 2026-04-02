export interface AuditLog {
  id: string;
  actionData: any | null; // JSON data containing details about the action
  actionFailureDetails: string | null;
  actionStatus: string | null;
  actionType: string | null;
  createdTime: string; // ISO date string from API
  customerId: string | null;
  entityId: string | null;
  entityName: string | null;
  entityType: string | null;
  tenantId: string | null;
  userId: string | null;
  userName: string | null;
  ipAddress: string | null;
}

// Entity types for filtering audit logs
export type AuditLogEntityType = 'ALARM' | 'CUSTOMER' | 'DASHBOARD' | 'DEVICE' | 'DEVICE_PROFILE' | 'USER' ;

export type AuditLogActionType =
  | 'ADDED'
  | 'UPDATED'
  | 'DELETED'
  | 'ATTRIBUTES_UPDATED'
  | 'ATTRIBUTES_DELETED'
  | 'RELATION_ADDED'
  | 'RELATION_REMOVED'
  | 'COMMAND_SENT'
  | 'ASSIGNED_TO_CUSTOMER'
  | 'UNASSIGNED_FROM_CUSTOMER'
  | 'ALARM_CLEARED'
  | 'ALARM_ACKNOWLEDGED'
  | 'ALARM_TRIGGERED'
  | 'MADE_DEVICE_PUBLIC'
  | 'MADE_DEVICE_PRIVATE'
  | 'LOGIN';

// Parameters for fetching audit logs
export interface GetAuditLogsParams {
  page?: number;
  limit?: number;
  textSearch?: string;
  actionTypes?: string[];
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  entityType?: AuditLogEntityType[]; // Support multiple entity types
  entityId?: string;
}

// Paginated response type for audit logs using OffsetPageData structure
export interface AuditLogsResponse {
  data: AuditLog[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}
