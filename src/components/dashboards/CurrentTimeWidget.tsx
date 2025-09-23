import { Card, CardContent, Typography } from '@mui/material';
import { startTime } from './utils';
import { useEffect, useState } from 'react';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useTranslation } from 'react-i18next';

export const CurrentTimeWidget: React.FC<{ snapshot?: DeviceSnapshot }> = ({ snapshot }) => {
  const { t } = useTranslation();
  const [currentTime, setCurrentTime] = useState<{ localTime?: string; unitTime?: string }>({
    localTime: '',
    unitTime: '',
  });

  useEffect(() => {
    function updateTime(timezone?: string | null) {
      const newTime = startTime(timezone);
      setCurrentTime(newTime);
      setTimeout(() => updateTime(timezone), 500);
    }
    updateTime(snapshot?.timezone);
  }, [snapshot?.timezone]);

  return (
    <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
      <CardContent>
        <Typography variant="h5" align="left" gutterBottom>
          {t('pages.dashboards.localTime')}: {currentTime.localTime}
        </Typography>
        <Typography variant="h5" align="left">
          {t('pages.dashboards.unitTime')}: {currentTime.unitTime}
        </Typography>
      </CardContent>
    </Card>
  );
};
