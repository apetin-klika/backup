import { Marker } from 'react-leaflet';
import { L } from '../../../../utils/leafletConfig';
import { type DeviceSnapshot } from '../utils';
import type { DeviceType } from '../../../../types/device';
import { useMemo } from 'react';
import { parseFloatMetric } from '../../../../utils/parseFloatMetric';

const getDeviceIcon = (deviceType: string) => {
  return L.divIcon({
    className: `device-icon ${getMarkerColorByType(deviceType as DeviceType)}`,
    html: `<div class="device-icon-wrapper">
      <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="50" />
      </svg>
      
    </div>`,
    iconSize: [10, 10],
  });
};

const getMarkerColorByType = (type: DeviceType): string => {
  switch (type) {
    case 'HWWS':
      return 'device-icon-hwws';
    case 'LWC':
      return 'device-icon-lwc';
    default:
      return 'device-icon';
  }
};

interface DeviceMarkerUnclusteredProps {
  item: DeviceSnapshot;
  isSelected?: boolean;
  isComparison?: boolean;
  comparisonIndex?: number;
  children?: React.ReactNode;
}

export const DeviceMarkerUnclustered = ({ item, children }: DeviceMarkerUnclusteredProps) => {
  const { markerIcon, zOffset } = useMemo(() => {
    const marker = getDeviceIcon(item.type as DeviceType);

    const zOffset = 0;

    return { markerIcon: marker, zOffset };
  }, [item]);

  const latitude = parseFloatMetric(item?.lat);
  const longitude = parseFloatMetric(item?.lon);

  // Skip rendering if coordinates are invalid
  if (latitude == null || longitude == null) {
    return null;
  }

  return (
    <Marker position={[latitude, longitude]} icon={markerIcon} zIndexOffset={zOffset} deviceId={item.id}>
      {children}
    </Marker>
  );
};
