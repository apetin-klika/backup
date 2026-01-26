import { SensorPopup } from './SensorPopup';
import { SirenPopup } from './SirenPopup';
import { LightsPopup } from './LightsPopup';
import { type DeviceSnapshot } from '../../utils';
import type { DeviceType } from '../../../../../types/device';

export interface DevicePopupProps {
  telemetryItem: DeviceSnapshot;
  children?: React.ReactNode;
}

const devicePopupMap: Record<DeviceType, React.FC<DevicePopupProps>> = {
  LWC: LightsPopup,
  HWWS: SirenPopup,
  AWARE: SensorPopup,
  ALERT2: SensorPopup,
};

export const DevicePopup: React.FC<DevicePopupProps> = (props) => {
  const DevicePopupComponent = devicePopupMap[props.telemetryItem.type as DeviceType] || SensorPopup;

  return <DevicePopupComponent {...props}>{props.children}</DevicePopupComponent>;
};
