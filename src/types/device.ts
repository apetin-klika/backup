import type { DeviceImageSchedule } from '../store/api/devicesApi';

export interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

export interface DeviceAlarmSettings {
  enabled: boolean;
  usersList: string[];
}

export interface DeviceImageSchedule {
  enabled: boolean;
  schedule: Partial<Record<string, string[]>>;
}

export interface Device {
  additionalInfo: string | null;
  alarmSettings: DeviceAlarmSettings | null;
  createdTime: Timestamp;
  customerId: string | null;
  deviceProfileId: string;
  id: string;
  imageSchedule: DeviceImageSchedule | null;
  label: string | null;
  name: string;
  public: boolean;
  searchText: string | null;
  tenantId: string;
  type: string | null;
  updatedTime: Timestamp;
  imageSchedule?: DeviceImageSchedule;
}

export interface DeviceProfile {
  id: string;
  name: string;
  description: string | null;
  type: string;
}
