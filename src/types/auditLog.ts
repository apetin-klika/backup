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
export type AuditLogEntityType = 'ALARM' | 'CUSTOMER' | 'DASHBOARD' | 'DEVICE' | 'DEVICE_PROFILE' | 'USER' | 'COMMAND';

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
