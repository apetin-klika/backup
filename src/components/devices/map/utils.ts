import { isHWWSDeviceConfiguration, isLWCDeviceConfiguration, type Device, type DeviceImageSchedule } from '../../../types/device';
import type { DeviceTimeseries, Telemetry, TelemetryForDevice } from '../../../types/telemetry';
import { isSirenFunctionStateRed } from '../../../services/sirenService';

interface DeviceMetrics {
  [key: string]: string | null;
}

const unpackTelemetry = (telemetry: Telemetry[]) => {
  return telemetry.reduce((obj, item) => {
    return {
      ...obj,
      [item.key]: item.value,
    };
  }, {} as DeviceMetrics);
};

export type DeviceSnapshot = {
  id: string;
  name: string;
  label?: string | null;
  type: string;
  deviceData?: Device['data'];
  dataTimestamp?: number;
} & DeviceMetrics;

export interface DeviceWithSchedule {
  id: string;
  name: string;
  scheduleEnabled: boolean;
  imei?: string | null;
  nodeId?: string | null;
  imgHoldEnable?: string | null;
  imgHoldStart?: string | null;
  imgHoldEnd?: string | null;
  schedule: DeviceImageSchedule['schedule'];
}
export interface ClusterCategory {
  color: string;
  count: number;
}

export const getDeviceSnapshot = (data: TelemetryForDevice): DeviceSnapshot => {
  const unpacked = unpackTelemetry(data.telemetry);
  return {
    id: data.id,
    name: data.name,
    label: data.label,
    type: data.type,
    deviceData: data.data,
    dataTimestamp: data.telemetry.find((item) => item.key === 'timestamp')?.value,
    ...unpacked,
  } as DeviceSnapshot;
};

export const getDeviceMetricsFromTimeseries = (data: DeviceTimeseries[]): DeviceMetrics => {
  const unpacked = unpackTelemetry(data.map((item) => ({ key: item.key, value: item.value })));
  return {
    ...unpacked,
  };
};

export const getMetricTimestamp = (data: DeviceTimeseries[], key: string): number | undefined => {
  return data.find((item) => item.key === key)?.ts;
};

export const getDataTimestamp = (data: DeviceTimeseries[]): number | undefined => {
  return getMetricTimestamp(data, 'IMEI');
};

export const isDeviceInRedState = (deviceSnapshot: DeviceSnapshot): boolean => {
  if (deviceSnapshot.type === 'HWWS' && deviceSnapshot.sirenFunctionState) {
    return isSirenFunctionStateRed(deviceSnapshot.sirenFunctionState);
  }

  if (deviceSnapshot.type === 'LWC' && deviceSnapshot.lightStatus) {
    return Number(deviceSnapshot.lightStatus) === 1;
  }
  return false;
};

export const isIndicatorDeviceInSensorTriggeredMode = (deviceSnapshot: DeviceSnapshot): boolean => {
  if (deviceSnapshot.deviceData && isLWCDeviceConfiguration(deviceSnapshot.deviceData, deviceSnapshot.type)) {
    return deviceSnapshot.deviceData.lightsEnabled;
  }

  if (deviceSnapshot.deviceData && isHWWSDeviceConfiguration(deviceSnapshot.deviceData, deviceSnapshot.type)) {
    return deviceSnapshot.deviceData.sirenEnabled;
  }
  
  return false;
};
    