import type { DeviceSnapshot } from './utils';

interface DevicePopupProps {
  telemetryItem: DeviceSnapshot;
}

export const DevicePopup: React.FC<DevicePopupProps> = ({ telemetryItem }) => (
  <>
    Device name: <strong>{telemetryItem.name}</strong>
    <br />
    Longitude: <strong>{telemetryItem.lon}</strong>
    <br />
    Latitude: <strong>{telemetryItem.lat}</strong>
  </>
);
