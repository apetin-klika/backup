import { Box, Typography, CircularProgress, IconButton, Dialog, DialogContent } from '@mui/material';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import { t } from 'i18next';
import { ResponsiveContainer, type ResponsiveContainerProps } from 'recharts';
import { useState, useEffect, useRef } from 'react';

interface ChartContainerProps {
  isLoading?: boolean;
  title: string;
  children: ResponsiveContainerProps['children'];
}
interface ChartContentProps extends ChartContainerProps {
  isExpanded: boolean;
  setFullscreenChart: (state: boolean) => void;
}

const ChartContent = ({ isLoading, title, children, isExpanded, setFullscreenChart }: ChartContentProps) => {
  const [isRendering, setIsRendering] = useState(false);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const checkIntervalRef = useRef<number | null>(null);
  const hasStartedRenderingRef = useRef(false);

  // When data loading completes, start tracking render phase
  useEffect(() => {
    if (!isLoading && !hasStartedRenderingRef.current) {
      hasStartedRenderingRef.current = true;
      setIsRendering(true);

      // Poll for SVG presence - this handles the async nature of Recharts rendering
      let checkCount = 0;
      const maxChecks = 150; // 15 seconds max (100ms intervals)
      
      const checkForChart = () => {
        checkCount++;
        
        if (chartContainerRef.current) {
          const svg = chartContainerRef.current.querySelector('svg');
          const hasContent = svg && svg.children.length > 0;
          
          if (hasContent) {
            // Chart is rendered, wait a bit more for paint to complete
            setTimeout(() => {
              setIsRendering(false);
              hasStartedRenderingRef.current = false;
              if (checkIntervalRef.current) {
                clearInterval(checkIntervalRef.current);
                checkIntervalRef.current = null;
              }
            }, 300); // Extra buffer for final paint
          } else if (checkCount >= maxChecks) {
            // Timeout - hide loader anyway
            setIsRendering(false);
            hasStartedRenderingRef.current = false;
            if (checkIntervalRef.current) {
              clearInterval(checkIntervalRef.current);
              checkIntervalRef.current = null;
            }
          }
        }
      };

      // Start polling after a brief delay
      setTimeout(() => {
        checkIntervalRef.current = window.setInterval(checkForChart, 100);
      }, 100);

      return () => {
        if (checkIntervalRef.current) {
          clearInterval(checkIntervalRef.current);
          checkIntervalRef.current = null;
        }
      };
    }
  }, [isLoading]);

  // Reset rendering state when loading starts again
  useEffect(() => {
    if (isLoading) {
      hasStartedRenderingRef.current = false;
      setIsRendering(false);
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
    }
  }, [isLoading]);

  const showLoader = isLoading || isRendering;
  const loadingMessage = isLoading ? undefined : isRendering ? t('common.renderingCharts') : undefined;

  return (
    <Box
      sx={{
        width: '100%',
        height: isExpanded ? '100%' : { xs: '300px', md: '400px' },
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2}}>
        <Typography variant="h6">{title}</Typography>
        {isExpanded ? (
          <IconButton onClick={() => setFullscreenChart(false)} aria-label={t('common.exitFullscreen')}>
            <FullscreenExitIcon />
          </IconButton>
        ) : (
          <IconButton onClick={() => setFullscreenChart(true)} aria-label={t('common.fullscreen')}>
            <FullscreenIcon />
          </IconButton>
        )}
      </Box>

      {showLoader && (
        <Box 
          sx={{ 
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: 2,
            bgcolor: 'background.paper',
            zIndex: 10,
          }}
        >
          <CircularProgress />
          {loadingMessage && (
            <Typography variant="body2" color="text.secondary">
              {loadingMessage}
            </Typography>
          )}
        </Box>
      )}
      <Box 
        ref={chartContainerRef} 
        sx={{ 
          width: '100%', 
          height: '100%',
          visibility: showLoader ? 'hidden' : 'visible',
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </Box>
    </Box>
  );
};

export const ChartContainer = (props: ChartContainerProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!isExpanded) {
    return <ChartContent isExpanded={isExpanded} setFullscreenChart={setIsExpanded} {...props} />;
  }

  return (
    <Dialog
      open={true}
      onClose={() => setIsExpanded(false)}
      fullScreen
      PaperProps={{ sx: { bgcolor: 'background.default' } }}
    >
      <DialogContent sx={{ p: 1, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ flex: 1, p: 2 }}>
          <ChartContent isExpanded={isExpanded} setFullscreenChart={setIsExpanded} {...props} />
        </Box>
      </DialogContent>
    </Dialog>
  );
};
