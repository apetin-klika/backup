import { Box } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { TileLayer, useMap } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import { envVarsLoader } from '../../../utils/env-var-loader';
import 'leaflet.markercluster';
import 'leaflet.markercluster.layersupport';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import './map.css';

interface BaseMapProps {
  isFullscreen?: boolean;
  children: React.ReactNode;
}

export const BaseMap: React.FC<BaseMapProps> = ({ isFullscreen, children }) => {
  const map = useMap();
  const { t } = useTranslation();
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

  const tileUrl = env.esriApiKey
    ? `https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}?token=${env.esriApiKey}`
    : 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

  return (
    <>
      <TileLayer url={tileUrl} attribution="Powered by <a href='https://www.esri.com/'>Esri</a>" />
      {children}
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
