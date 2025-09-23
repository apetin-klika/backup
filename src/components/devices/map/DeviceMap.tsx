import React, { memo, useEffect } from 'react';
import { CircularProgress, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import './map.css';
import { L } from '../../../utils/leafletConfig';
import 'leaflet.markercluster';
import { type DeviceSnapshot } from './utils';
import { DevicePopup } from './DevicePopup';
import { createRoot } from 'react-dom/client';
import deviceIconUrl from './device_icon.png';
import { DeviceTooltip } from './DeviceTooltip';

const deviceIcon = new L.Icon({
  iconUrl: deviceIconUrl,
  iconSize: [33, 50],
});

function MarkerCluster({ data, map }: { data: DeviceSnapshot[]; map: L.Map }) {
  useEffect(() => {
    const markers = L.markerClusterGroup();

    data.forEach((telemetryItem) => {
      const latitude = telemetryItem?.lat;
      const longitude = telemetryItem?.lon;
      if (latitude && longitude) {
        const marker = L.marker([+latitude, +longitude], { icon: deviceIcon });
        const popupNode = document.createElement('div');
        const popupRoot = createRoot(popupNode);
        popupRoot.render(<DevicePopup telemetryItem={telemetryItem} />);
        marker.bindPopup(popupNode, { maxWidth: 350 });

        const tooltipNode = document.createElement('div');
        const tooltipRoot = createRoot(tooltipNode);
        tooltipRoot.render(<DeviceTooltip name={telemetryItem.name} />);

        marker.bindTooltip(tooltipNode, {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
          className: 'device-label',
        });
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
  data: DeviceSnapshot[];
  isLoading?: boolean;
}

const DeviceMapContainer: React.FC<DeviceMapProps> = memo(({ data, isLoading }) => {
  const { t } = useTranslation();

  return (
    <>
      {isLoading ? (
        <CircularProgress />
      ) : data.length > 0 ? (
        <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: '100%', width: '100%' }}>
          <DeviceMap data={data} />
        </MapContainer>
      ) : (
        <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
      )}
    </>
  );
});

const DeviceMap: React.FC<DeviceMapProps> = ({ data }) => {
  const map = useMap();

  return (
    <>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <MarkerCluster map={map} data={data} />
    </>
  );
};

export default DeviceMapContainer;
