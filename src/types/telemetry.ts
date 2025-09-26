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

type AggregationType = 'NONE' | 'MIN' | 'MAX' | 'AVG' | 'SUM' | 'COUNT';

export interface LatestTelemetryForDeviceParams {
  deviceId?: string;
  agg?: AggregationType;
  keys?: string[];
  interval?: number;
  limit?: number;
  startTs?: number;
  endTs?: number;
}

export interface DeviceTimeseries {
  ts: number;
  key: string;
  value: string | null;
}

export interface TimeseriesTelemetry {
  ts: number;
  value: string | null;
}
