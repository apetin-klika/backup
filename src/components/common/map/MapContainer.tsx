import React, { memo, useState } from 'react';
import { CircularProgress, IconButton, Box } from '@mui/material';
import { Fullscreen, FullscreenExit } from '@mui/icons-material';
import { MapContainer as LeafletMapContainer, ScaleControl } from 'react-leaflet';
import { BaseMap } from './BaseMap';
import Control from './Control';

interface MapContainerProps<T> {
  data: T[];
  isLoading?: boolean;
  children: React.ReactNode;
  zoom?: number;
}

export const MapContainer: React.FC<MapContainerProps<unknown>> = memo((props) => {
  const { isLoading = false, children, zoom } = props;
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
      <LeafletMapContainer
        center={[51.505, -0.09]}
        zoom={zoom || 13}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
        doubleClickZoom={true}
      >
        <Control position="topleft">
          {isLoading && (
            <Box
              sx={{
                border: '2px solid rgba(0, 0, 0, 0.2)',
                background: '#fff',
                backgroundClip: 'padding-box',
                borderRadius: '5px',
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CircularProgress size={18} />
              </Box>
            </Box>
          )}
        </Control>

        <Control prepend position="topright">
          <IconButton
            onClick={toggleFullscreen}
            sx={{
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
    </Box>
  );
});
