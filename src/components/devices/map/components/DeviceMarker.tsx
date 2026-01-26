import { Marker } from 'react-leaflet';
import { L } from '../../../../utils/leafletConfig';
import deviceIconUrl from './icons/device_icon.png';
import sirenIconUrl from './icons/siren_icon.png';
import lightsIconUrl from './icons/lights_icon.png';
import { isDeviceInAlarmState, type DeviceSnapshot } from '../utils';
import type { DeviceType } from '../../../../types/device';

const deviceIcon = new L.Icon({
  iconUrl: deviceIconUrl,
  iconSize: [33, 50],
});

const sirenIcon = new L.Icon({
  iconUrl: sirenIconUrl,
  iconSize: [33, 40],
});

const lightsIcon = new L.Icon({
  iconUrl: lightsIconUrl,
  iconSize: [33, 40],
});

const selectedDeviceIcon = new L.Icon({
  iconUrl: deviceIconUrl,
  iconSize: [45, 68],
  className: 'selected-device-icon',
});

const getMarkerIconByType = (type: DeviceType): L.Icon => {
  switch (type) {
    case 'HWWS':
      return sirenIcon;
    case 'LWC':
      return lightsIcon;
    default:
      return deviceIcon;
  }
};

const createComparisonIcon = (index: number) =>
  new L.Icon({
    iconUrl: deviceIconUrl,
    iconSize: [38, 57],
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
  let markerIcon = getMarkerIconByType(item.type as DeviceType);
  let zOffset = 0;
  if (isSelected) {
    markerIcon = selectedDeviceIcon;
    zOffset = 1000;
  } else if (isComparison) {
    markerIcon = createComparisonIcon(comparisonIndex);
    zOffset = 500;
  }

  if (isDeviceInAlarmState(item)) {
    markerIcon.options.className = 'device-alarm-state';
  }

  const latitude = Number(item?.lat);
  const longitude = Number(item?.lon);

  // Skip rendering if coordinates are invalid
  if (isNaN(latitude) || isNaN(longitude)) {
    return null;
  }

  return (
    <Marker position={[latitude, longitude]} icon={markerIcon} zIndexOffset={zOffset} deviceId={item.id}>
      {children}
    </Marker>
  );
};
