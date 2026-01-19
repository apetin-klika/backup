import 'leaflet';

declare module 'leaflet' {
  interface MarkerOptions {
    deviceId?: string;
  }
}
