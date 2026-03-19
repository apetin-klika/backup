import 'leaflet';
import { DeviceSnapshot } from '../components/devices/map/utils';

declare module 'leaflet' {
  interface MarkerOptions {
    deviceId?: string;
    deviceSnapshot?: DeviceSnapshot;
  }
}
