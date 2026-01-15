import { SensorPopup } from './SensorPopup';
import { SirenPopup } from './SirenPopup';
import { LightsPopup } from './LightsPopup';
import { type DeviceSnapshot } from './utils';
import { type NavigateFunction } from 'react-router-dom';
import type { DeviceType } from '../../../types/device';

interface DevicePopupProps {
  telemetryItem: DeviceSnapshot;
  dashboardId?: string;
  navigate?: NavigateFunction;
  isSelected?: boolean;
  isComparison?: boolean;
  canAddToComparison?: boolean;
  onComparisonToggle?: () => void;
}

const devicePopupMap: Record<DeviceType, React.FC<DevicePopupProps>> = {
  LWC: LightsPopup,
  HWWS: SirenPopup,
  AWARE: SensorPopup,
  ALERT2: SensorPopup,
};

export const DevicePopup: React.FC<DevicePopupProps> = ({
  telemetryItem,
  dashboardId,
  navigate,
  isSelected,
  isComparison,
  canAddToComparison,
  onComparisonToggle,
}) => {
  const DevicePopupComponent = devicePopupMap[telemetryItem.type as DeviceType] || SensorPopup;

  return (
    <DevicePopupComponent
      telemetryItem={telemetryItem}
      dashboardId={dashboardId}
      navigate={navigate}
      isSelected={isSelected}
      isComparison={isComparison}
      canAddToComparison={canAddToComparison}
      onComparisonToggle={onComparisonToggle}
    />
  );
};
