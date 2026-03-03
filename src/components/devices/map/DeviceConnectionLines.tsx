import React, { useEffect, useMemo, useState } from 'react';
import { Polyline } from 'react-leaflet';
import { useLazyGetDeviceRelationsQuery } from '../../../store/api';
import { canHaveTriggers, RELATION_TYPES } from '../../../types/device';
import type { DeviceSnapshot } from './utils';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

interface DeviceConnectionLinesProps {
  data: DeviceSnapshot[];
}

interface ConnectionLine {
  from: [number, number];
  to: [number, number];
  fromDeviceId: string;
  toDeviceId: string;
}

const CONNECTION_LINE_COLOR = '#1976d2';
const CONNECTION_LINE_WEIGHT = 2;
const CONNECTION_LINE_OPACITY = 0.6;
const CONNECTION_LINE_DASH_ARRAY = '5, 10';

/**
 * Component that draws dashed lines between HWWS/LWC devices and their triggering AWARE devices
 */
export const DeviceConnectionLines: React.FC<DeviceConnectionLinesProps> = ({ data }) => {
  const [fetchDeviceRelations] = useLazyGetDeviceRelationsQuery();
  const [connectionLines, setConnectionLines] = useState<ConnectionLine[]>([]);

  // Filter devices that can have triggers (HWWS and LWC)
  const targetDevices = useMemo(() => {
    return data.filter((device) => canHaveTriggers(device.type));
  }, [data]);

  // Build a lookup map of device coordinates by ID
  const deviceCoordsMap = useMemo(() => {
    const map = new Map<string, [number, number]>();
    data.forEach((device) => {
      const lat = parseFloatMetric(device.lat);
      const lon = parseFloatMetric(device.lon);
      if (lat != null && lon != null) {
        map.set(device.id, [lat, lon]);
      }
    });
    return map;
  }, [data]);

  // Fetch relations for all target devices and build connection lines
  useEffect(() => {
    if (targetDevices.length === 0) {
      setConnectionLines([]);
      return;
    }

    const fetchAllRelations = async () => {
      const lines: ConnectionLine[] = [];

      await Promise.all(
        targetDevices.map(async (targetDevice) => {
          const targetCoords = deviceCoordsMap.get(targetDevice.id);
          if (!targetCoords) return;

          try {
            const result = await fetchDeviceRelations(targetDevice.id).unwrap();
            const triggeredByRelations = result.filter((r) => r.relationType === RELATION_TYPES.TRIGGERED_BY);

            triggeredByRelations.forEach((relation) => {
              const sourceCoords = deviceCoordsMap.get(relation.id);
              if (sourceCoords) {
                lines.push({
                  from: sourceCoords,
                  to: targetCoords,
                  fromDeviceId: relation.id,
                  toDeviceId: targetDevice.id,
                });
              }
            });
          } catch (error) {
            // Silently ignore errors for individual device relation fetches
            console.warn(`Failed to fetch relations for device ${targetDevice.id}:`, error);
          }
        }),
      );

      setConnectionLines(lines);
    };

    fetchAllRelations();
  }, [targetDevices, deviceCoordsMap, fetchDeviceRelations]);

  if (connectionLines.length === 0) {
    return null;
  }

  return (
    <>
      {connectionLines.map((line) => (
        <Polyline
          key={`${line.fromDeviceId}-${line.toDeviceId}`}
          positions={[line.from, line.to]}
          pathOptions={{
            color: CONNECTION_LINE_COLOR,
            weight: CONNECTION_LINE_WEIGHT,
            opacity: CONNECTION_LINE_OPACITY,
            dashArray: CONNECTION_LINE_DASH_ARRAY,
          }}
        />
      ))}
    </>
  );
};
