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
  schedule: Record<string, string[]>;
}

export type SirenConfig = {
  enabled: boolean;
  primary: {
    host: string;
    port: number;
  };
  failover: {
    host: string;
    port: number;
  };
  coordinates?: {
    latitude: string;
    longitude: string;
  };
};

export type LightsConfig = {
  enabled: boolean;
  primary: {
    host: string;
    port: number;
  };
  failover: {
    host: string;
    port: number;
  };
  coordinates?: {
    latitude: string;
    longitude: string;
  };
};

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
  sirenConfig: SirenConfig | null;
  lightsConfig: LightsConfig | null;
}

export interface DeviceProfile {
  id: string;
  name: string;
  description: string | null;
  type: string;
}
