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
import 'leaflet.markercluster';
import { type DeviceSnapshot } from './utils';
import { envVarsLoader } from '../../../utils/env-var-loader';
import { useNavigate, useParams, type NavigateFunction } from 'react-router-dom';
import { DeviceMarkers } from './DeviceMarkers';

interface DeviceMapProps {
  data: DeviceSnapshot[];
  isLoading?: boolean;
  dashboardId?: string;
  navigate?: NavigateFunction;
  isFullscreen?: boolean;
  selectedDeviceId?: string;
  comparisonDeviceIds?: string[];
  onComparisonDeviceToggle?: (deviceIds: string[]) => void;
  canAddMoreDevices?: boolean;
}

const DeviceMapContainer: React.FC<DeviceMapProps> = memo((props) => {
  const {
    data,
    isLoading = false,
    selectedDeviceId,
    comparisonDeviceIds,
    onComparisonDeviceToggle,
    canAddMoreDevices,
  } = props;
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
          <MapContainer
            center={[51.505, -0.09]}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={false}
            doubleClickZoom={true}
          >
            <DeviceMap
              data={data}
              navigate={!deviceId ? navigate : undefined}
              dashboardId={dashboardId}
              isFullscreen={isFullscreen}
              selectedDeviceId={selectedDeviceId}
              comparisonDeviceIds={comparisonDeviceIds}
              onComparisonDeviceToggle={onComparisonDeviceToggle}
              canAddMoreDevices={canAddMoreDevices}
            />
          </MapContainer>
        </>
      ) : (
        <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
      )}
    </Box>
  );
});

const DeviceMap: React.FC<DeviceMapProps> = ({
  data,
  navigate,
  dashboardId,
  isFullscreen = false,
  selectedDeviceId,
  comparisonDeviceIds,
  onComparisonDeviceToggle,
  canAddMoreDevices,
}) => {
  const map = useMap();
  const { t } = useTranslation();
  const [esriToken, setEsriToken] = useState<string | null>(null);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const env = envVarsLoader();
  const mapContainerRef = useMemo(() => map.getContainer(), [map]);

  // Handle resize observer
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

  // Enable scroll zoom based on fullscreen mode or click-to-activate
  useEffect(() => {
    if (isFullscreen) {
      // In fullscreen mode, always enable scroll zoom
      map.scrollWheelZoom.enable();
      setShowScrollHint(false);
      return;
    }

    // In normal mode, require click to activate
    map.scrollWheelZoom.disable();

    const handleClick = () => {
      map.scrollWheelZoom.enable();
      setShowScrollHint(false);
    };

    const handleMouseLeave = () => {
      map.scrollWheelZoom.disable();
    };

    const handleMouseEnter = () => {
      // Show hint on first hover
      if (map.scrollWheelZoom.enabled()) {
        setShowScrollHint(false);
      } else {
        setShowScrollHint(true);
        setTimeout(() => setShowScrollHint(false), 2500);
      }
    };

    mapContainerRef.addEventListener('click', handleClick);
    mapContainerRef.addEventListener('mouseleave', handleMouseLeave);
    mapContainerRef.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      mapContainerRef.removeEventListener('click', handleClick);
      mapContainerRef.removeEventListener('mouseleave', handleMouseLeave);
      mapContainerRef.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [map, mapContainerRef, isFullscreen]);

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
      <DeviceMarkers
        map={map}
        data={data}
        navigate={navigate}
        dashboardId={dashboardId}
        selectedDeviceId={selectedDeviceId}
        comparisonDeviceIds={comparisonDeviceIds}
        onComparisonDeviceToggle={onComparisonDeviceToggle}
        canAddMoreDevices={canAddMoreDevices}
      />
      {showScrollHint && (
        <Box
          sx={{
            position: 'absolute',
            bottom: 10,
            left: 10,
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            color: 'text.secondary',
            padding: '6px 12px',
            borderRadius: '4px',
            zIndex: 1000,
            pointerEvents: 'none',
            fontSize: '12px',
            fontWeight: 400,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.2)',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          {t('pages.dashboards.mapScrollHint')}
        </Box>
      )}
    </>
  );
};

export default DeviceMapContainer;
