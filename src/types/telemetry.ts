import type { Device } from './device';

export interface Telemetry {
  key: string;
  value: string | null;
}

export interface TelemetryForDevice {
  id: string;
  name: string;
  label?: string | null;
  type: string;
  data?: Device['data'];
  telemetry: Telemetry[];
}

export interface LatestTelemetryForDevices {
  data: TelemetryForDevice[];
  hasNext: boolean;
}

export interface LatestTelemetryForDevicesParams {
  customerIds?: string[];
  deviceProfileId?: string;
  deviceTypes?: string[];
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

// Attribute scopes as defined in the backend
export type AttributeScope = 'CLIENT_SCOPE' | 'SERVER_SCOPE' | 'SHARED_SCOPE';

// Attribute data structure
export interface DeviceAttribute {
  key: string;
  value: string | number | boolean | object | null;
  lastUpdateTs: number;
  scope?: AttributeScope; // Optional scope field returned from API
}

// Parameters for fetching attributes
export interface GetAttributesParams {
  deviceId: string;
  scope?: AttributeScope;
  keys?: string[];
}
