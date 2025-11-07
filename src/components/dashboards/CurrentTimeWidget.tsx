import { Box, Card, CardContent, Typography, useTheme } from '@mui/material';
import { startTime } from './utils';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CHART_COLORS } from '../../constants/chartColors';

export const CurrentTimeWidget = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [currentTime, setCurrentTime] = useState(() => startTime());

  useEffect(() => {
    // Sync to the next second boundary for precise updates
    const syncToNextSecond = () => {
      const now = new Date();
      const msUntilNextSecond = 1000 - now.getMilliseconds();
      
      const timeoutId = setTimeout(() => {
        setCurrentTime(startTime());
        
        // After syncing, use interval that re-syncs periodically
        const intervalId = setInterval(() => {
          setCurrentTime(startTime());
        }, 1000);
        
        // Store interval ID for cleanup
        (timeoutId as any).intervalId = intervalId;
      }, msUntilNextSecond);
      
      return timeoutId;
    };

    const timeoutId = syncToNextSecond();

    return () => {
      clearTimeout(timeoutId);
      if ((timeoutId as any).intervalId) {
        clearInterval((timeoutId as any).intervalId);
      }
    };
  }, []);

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent
        sx={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          height: '100%',
          gap: 4,
          py: { xs: 1.5, sm: 2 },
          '&:last-child': {
            paddingBottom: { xs: '12px', sm: '16px' },
          },
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <Typography
            variant="body2"
            sx={{
              fontSize: { xs: '0.7rem', sm: '0.75rem', xl: '0.8rem' },
              color: 'text.secondary',
              fontWeight: 500,
              mb: 0.5,
            }}
          >
            {t('pages.dashboards.localTime')}
          </Typography>
          <Typography
            variant="h5"
            sx={{
              fontSize: { xs: '1.25rem', sm: '1.4rem', xl: '1.5rem' },
              fontWeight: 600,
              color: theme.palette.custom.main,
              letterSpacing: '0.02em',
            }}
          >
            {currentTime.localTime}
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'center' }}>
          <Typography
            variant="body2"
            sx={{
              fontSize: { xs: '0.7rem', sm: '0.75rem', xl: '0.8rem' },
              color: 'text.secondary',
              fontWeight: 500,
              mb: 0.5,
            }}
          >
            UTC {t('pages.dashboards.sensorData.time')}
          </Typography>
          <Typography
            variant="h5"
            sx={{
              fontSize: { xs: '1.25rem', sm: '1.4rem', xl: '1.5rem' },
              fontWeight: 600,
              color: CHART_COLORS.success,
              letterSpacing: '0.02em',
            }}
          >
            {currentTime.utcTime}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};
