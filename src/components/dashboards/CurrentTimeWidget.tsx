import { Card, CardContent, Typography } from '@mui/material';
import { startTime } from './utils';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const CurrentTimeWidget = () => {
  const { t } = useTranslation();
  const [currentTime, setCurrentTime] = useState<{ localTime?: string; utcTime?: string }>({
    localTime: '',
    utcTime: '',
  });

  useEffect(() => {
    function updateTime() {
      const newTime = startTime();
      setCurrentTime(newTime);
      setTimeout(() => updateTime(), 500);
    }
    updateTime();
  }, []);

  return (
    <Card sx={{ textAlign: 'center', height: '100%' }}>
      <CardContent
        sx={{
          '&:last-child': {
            paddingBottom: '16px',
          },
        }}
      >
        <Typography variant="h5" sx={{ fontSize: { xs: '1rem', xl: '1.2rem' } }} align="left" gutterBottom>
          {t('pages.dashboards.localTime')}: {currentTime.localTime}
        </Typography>
        <Typography variant="h5" sx={{ fontSize: { xs: '1rem', xl: '1.2rem' } }} align="left">
          UTC {t('pages.dashboards.sensorData.time')}: {currentTime.utcTime}
        </Typography>
      </CardContent>
    </Card>
  );
};
