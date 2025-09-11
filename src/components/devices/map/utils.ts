import type { Telemetry, TelemetryForDevice } from '../../../types/telemetry';

interface DeviceMetrics {
  lat: number | null;
  lon: number | null;
  [key: string]: string | number | null;
}

const unpackTelemetry = (telemetry: Telemetry[]) => {
  return telemetry.reduce((obj, item) => {
    if (item.key === 'lat' || item.key === 'lon') {
      return {
        ...obj,
        [item.key]: item.value ? parseFloat(item.value) : null,
      };
    }

    return {
      ...obj,
      [item.key]: item.value,
    };
  }, {} as DeviceMetrics);
};

export interface DeviceSnapshot {
  id: string;
  name: string;
  lat: number | null;
  lon: number | null;
  [key: string]: string | number | null;
}

export const getDeviceSnapshot = (data: TelemetryForDevice): DeviceSnapshot => {
  const unpacked = unpackTelemetry(data.telemetry);
  return {
    id: data.id,
    name: data.name,
    ...unpacked,
  };
};
