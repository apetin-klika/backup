import React, { memo, useEffect, useMemo, useState } from 'react';
import { CircularProgress, Typography, IconButton, Box } from '@mui/material';
import { Fullscreen, FullscreenExit } from '@mui/icons-material';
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
import { envVarsLoader } from '../../../utils/env-var-loader';
import { useNavigate, useParams, type NavigateFunction } from 'react-router-dom';

const deviceIcon = new L.Icon({
  iconUrl: deviceIconUrl,
  iconSize: [33, 50],
});

function MarkerCluster({
  data,
  map,
  navigate,
  dashboardId,
}: {
  data: DeviceSnapshot[];
  map: L.Map;
  dashboardId?: string;
  navigate?: NavigateFunction;
}) {
  useEffect(() => {
    const markers = L.markerClusterGroup();

    // TEMPORARY: Simple hash function to generate consistent seed from device name
    const hashString = (str: string): number => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      return Math.abs(hash);
    };

    // TEMPORARY: Seeded random number generator
    const seededRandom = (seed: number): number => {
      const x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };

    // TEMPORARY: Generate consistent USA coordinates based on device name
    const getSeededUSACoords = (deviceName: string) => {
      const seed = hashString(deviceName);
      const latRandom = seededRandom(seed);
      const lonRandom = seededRandom(seed + 1);

      return {
        lat: 35 + latRandom * 10, // 35°N to 45°N
        lon: -105 + lonRandom * 10, // -105°W to -95°W
      };
    };

    data.forEach((telemetryItem) => {
      const latitude = telemetryItem?.lat;
      const longitude = telemetryItem?.lon;
      if (latitude && longitude) {
        // TEMPORARY: Use seeded USA coordinates based on device name
        const randomCoords = getSeededUSACoords(telemetryItem.name);
        const finalLatitude = randomCoords.lat;
        const finalLongitude = randomCoords.lon;

        const marker = L.marker([finalLatitude, finalLongitude], { icon: deviceIcon });
        const popupNode = document.createElement('div');
        const popupRoot = createRoot(popupNode);
        popupRoot.render(<DevicePopup telemetryItem={telemetryItem} dashboardId={dashboardId} navigate={navigate} />);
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
  dashboardId?: string;
  navigate?: NavigateFunction;
}

const DeviceMapContainer: React.FC<DeviceMapProps> = memo((props) => {
  const { data, isLoading = false } = props;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId: string }>();
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <Box
      sx={{
        position: isFullscreen ? 'fixed' : 'relative',
        top: isFullscreen ? 0 : 'auto',
        left: isFullscreen ? 0 : 'auto',
        right: isFullscreen ? 0 : 'auto',
        bottom: isFullscreen ? 0 : 'auto',
        width: isFullscreen ? '100vw' : '100%',
        height: isFullscreen ? '100vh' : '100%',
        zIndex: isFullscreen ? 1300 : 'auto',
        backgroundColor: 'white',
      }}
    >
      {isLoading ? (
        <CircularProgress />
      ) : data.length > 0 ? (
        <>
          <IconButton
            onClick={toggleFullscreen}
            sx={{
              position: 'absolute',
              top: 10,
              right: 10,
              zIndex: 1000,
              backgroundColor: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
              },
              boxShadow: 2,
            }}
          >
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
          <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: '100%', width: '100%' }}>
            <DeviceMap data={data} navigate={!deviceId ? navigate : undefined} dashboardId={dashboardId} />
          </MapContainer>
        </>
      ) : (
        <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
      )}
    </Box>
  );
});

const DeviceMap: React.FC<DeviceMapProps> = ({ data, navigate, dashboardId }) => {
  const map = useMap();
  const [esriToken, setEsriToken] = useState<string | null>(null);
  const env = envVarsLoader();
  const mapContainerRef = useMemo(() => map.getContainer(), [map]);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(() => {
      if (mapContainerRef) {
        map.invalidateSize();
      }
    });

    resizeObserver.observe(mapContainerRef);

    return () => {
      resizeObserver.unobserve(mapContainerRef);
    };
  }, [map, mapContainerRef]);

  useEffect(() => {
    const getEsriToken = async () => {
      if (!env.esriClientId || !env.esriClientSecret) {
        console.warn('Esri credentials not configured, map may not load properly');
        return;
      }

      try {
        const response = await fetch('https://www.arcgis.com/sharing/rest/oauth2/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: env.esriClientId,
            client_secret: env.esriClientSecret,
            grant_type: 'client_credentials',
          }),
        });

        const data = await response.json();
        if (data.access_token) {
          setEsriToken(data.access_token);
        }
      } catch (error) {
        console.error('Failed to obtain Esri token:', error);
      }
    };

    getEsriToken();
  }, [env.esriClientId, env.esriClientSecret]);

  const tileUrl = esriToken
    ? `https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}?token=${esriToken}`
    : 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

  return (
    <>
      <TileLayer url={tileUrl} attribution="Powered by <a href='https://www.esri.com/'>Esri</a>" />
      <MarkerCluster map={map} data={data} navigate={navigate} dashboardId={dashboardId} />
    </>
  );
};

export default DeviceMapContainer;
