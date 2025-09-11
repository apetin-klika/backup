import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import L from 'leaflet';
import 'leaflet.markercluster';
import type { TelemetryForDevice } from '../../../types/telemetry';
import { getDeviceSnapshot, type DeviceSnapshot } from './utils';
import { DevicePopup } from './DevicePopup';
import { createRoot } from 'react-dom/client';

function MarkerCluster({ data, map }: { data: DeviceSnapshot[]; map: L.Map }) {
  useEffect(() => {
    const markers = L.markerClusterGroup();

    data.forEach((telemetryItem) => {
      const latitude = telemetryItem?.lat;
      const longitude = telemetryItem?.lon;
      if (latitude && longitude) {
        const marker = L.marker([+latitude, +longitude]);
        const tooltipNode = document.createElement('div');
        const root = createRoot(tooltipNode);
        root.render(<DevicePopup telemetryItem={telemetryItem} />);
        marker.bindPopup(tooltipNode);
        markers.addLayer(marker);
      }
    });

    map.addLayer(markers);

    if (markers.getLayers().length > 0) {
      map.fitBounds(markers.getBounds());
    }

    return () => {
      map.removeLayer(markers);
    };
  }, [map, data]);

  return null;
}

interface DeviceMapProps {
  data: TelemetryForDevice[];
}

const DeviceMapContainer: React.FC<DeviceMapProps> = ({ data }) => {
  return (
    <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: '500px', width: '100%' }}>
      <DeviceMap data={data} />
    </MapContainer>
  );
};

const DeviceMap: React.FC<DeviceMapProps> = ({ data }) => {
  const map = useMap();
  const deviceSnapshots = useMemo(() => data.map(getDeviceSnapshot), [data]);
  console.log(deviceSnapshots);
  return (
    <>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <MarkerCluster map={map} data={deviceSnapshots} />
    </>
  );
};

export default DeviceMapContainer;
