export interface Telemetry {
  key: string;
  value: string | null;
}

export interface TelemetryForDevice {
  id: string;
  name: string;
  telemetry: Telemetry[];
}

export interface LatestTelemetryForDevices {
  data: TelemetryForDevice[];
  hasNext: boolean;
}

export interface LatestTelemetryForDevicesParams {
  customerIds?: string[];
  deviceProfileId?: string;
  page?: number;
  pageSize?: number;
  keys?: string[];
}
