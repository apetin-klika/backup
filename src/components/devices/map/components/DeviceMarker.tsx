import { Marker } from 'react-leaflet';
import { L } from '../../../../utils/leafletConfig';
import deviceIconUrl from './icons/device_icon.png';
import sirenIconUrl from './icons/siren_icon.png';
import lightsIconUrl from './icons/lights_icon.png';
import { isDeviceInRedState, type DeviceSnapshot } from '../utils';
import type { DeviceType } from '../../../../types/device';
import type { IconOptions } from 'leaflet';
import { useMemo } from 'react';
import { parseFloatMetric } from '../../../../utils/parseFloatMetric';

const deviceIcon = {
  iconUrl: deviceIconUrl,
  iconSize: [22, 33] as [number, number],
};

const sirenIcon = {
  iconUrl: sirenIconUrl,
  iconSize: [19, 22] as [number, number],
};

const lightsIcon = {
  iconUrl: lightsIconUrl,
  iconSize: [17, 20] as [number, number],
};

const selectedDeviceIcon = {
  iconUrl: deviceIconUrl,
  iconSize: [20, 30] as [number, number],
  className: 'selected-device-icon',
};

const getMarkerIconByType = (type: DeviceType): Partial<IconOptions> => {
  switch (type) {
    case 'HWWS':
      return sirenIcon;
    case 'LWC':
      return lightsIcon;
    default:
      return deviceIcon;
  }
};

const createComparisonIcon = (index: number) => ({
  iconUrl: deviceIconUrl,
  iconSize: [33, 50] as [number, number],
  className: `comparison-device-icon-${index}`,
});

interface DeviceMarkerProps {
  item: DeviceSnapshot;
  isSelected?: boolean;
  isComparison?: boolean;
  comparisonIndex?: number;
  children?: React.ReactNode;
}

export const DeviceMarker = ({ item, isSelected, isComparison, comparisonIndex = -1, children }: DeviceMarkerProps) => {
  const { markerIcon, zOffset } = useMemo(() => {
    let marker = getMarkerIconByType(item.type as DeviceType);

    let zOffset = 0;
    if (isSelected) {
      marker = selectedDeviceIcon;
      zOffset = 1000;
    } else if (isComparison) {
      marker = createComparisonIcon(comparisonIndex);
      zOffset = 500;
    }

    if (isDeviceInRedState(item)) {
      marker = {
        ...marker,
        className: marker.className + ' device-alarm-state',
      };
    }

    const markerIcon = new L.Icon(marker);
    return { markerIcon, zOffset };
  }, [item, isSelected, isComparison, comparisonIndex]);

  const latitude = parseFloatMetric(item?.lat);
  const longitude = parseFloatMetric(item?.lon);

  // Skip rendering if coordinates are invalid
  if (latitude == null || longitude == null) {
    return null;
  }

  return (
    <Marker
      position={[latitude, longitude]}
      icon={markerIcon}
      zIndexOffset={zOffset}
      deviceId={item.id}
      deviceSnapshot={item}
    >
      {children}
    </Marker>
  );
};
