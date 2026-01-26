import React, { memo, useState } from 'react';
import { CircularProgress, Typography, IconButton, Box } from '@mui/material';
import { Fullscreen, FullscreenExit } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { MapContainer as LeafletMapContainer, ScaleControl } from 'react-leaflet';
import { BaseMap } from './BaseMap';
import Control from './Control';

interface MapContainerProps<T> {
  data: T[];
  isLoading?: boolean;
  children: React.ReactNode;
}

export const MapContainer: React.FC<MapContainerProps<unknown>> = memo((props) => {
  const { data, isLoading = false, children } = props;
  const { t } = useTranslation();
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
          <LeafletMapContainer
            center={[51.505, -0.09]}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={false}
            doubleClickZoom={true}
          >
            <Control prepend position="topright">
              <IconButton
                onClick={toggleFullscreen}
                sx={{
                  // position: 'absolute',
                  // top: 10,
                  // right: 10,
                  // zIndex: 1000,
                  backgroundColor: 'white',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  },
                  boxShadow: 2,
                }}
              >
                {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
              </IconButton>
            </Control>
            <BaseMap isFullscreen={isFullscreen}>{children}</BaseMap>
            <ScaleControl position="bottomright" />
          </LeafletMapContainer>
        </>
      ) : (
        <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
      )}
    </Box>
  );
});
