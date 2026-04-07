export type AlarmSeverity = 'CRITICAL' | 'MAJOR' | 'MINOR' | 'WARNING';

export type AlarmStatus = 'ANY' | 'ACTIVE' | 'CLEARED' | 'ACK' | 'UNACK';

export interface Alarm {
  id: string;
  tenantId: string;
  customerId: string;
  originatorId: string;
  type: string;
  severity: AlarmSeverity;
  startTs: string;
  endTs: string | null;
  ackTs: string | null;
  createdTime: string;
  cleared: boolean;
  acknowledged: boolean;
  assignTs: string | null;
  assigneeId: string | null;
  additionalInfo?: Record<string, any> | null;
}

export interface AlarmsResponse {
  data: Alarm[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

export interface GetAlarmsParams {
  page?: number;
  limit?: number;
  textSearch?: string;
  statusList?: AlarmStatus[];
  severityList?: AlarmSeverity[];
  typeList?: string[];
  customerIds?: string[];
  startDate?: string;
  endDate?: string;
}

export interface GetEntityAlarmsParams extends GetAlarmsParams {
  entityType: 'DEVICE';
  entityId: string;
}

export type BatchAlarmAction = 'ACKNOWLEDGE' | 'CLEAR' | 'CLEAR_AND_ACKNOWLEDGE';

export interface BatchAlarmActionRequest {
  ids: string[];
  action: BatchAlarmAction;
}

export interface BatchAlarmActionResponse {
  succeeded: Alarm[];
  failed: Array<{
    id: string;
    reason: string;
  }>;
}