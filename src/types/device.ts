import type { DeviceImageSchedule } from '../store/api/devicesApi';

export interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

export interface Device {
  additionalInfo: string | null;
  createdTime: Timestamp;
  customerId: string | null;
  deviceProfileId: string;
  id: string;
  label: string | null;
  name: string;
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
