import React from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Typography, Box, Paper, CircularProgress } from '@mui/material';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useGetDeviceSnapshot } from '../store/api/telemetryApi';
import { SensorDataContainer } from '../components/dashboards/SensorDataContainer';

export const DeviceDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { deviceId } = useParams<{ deviceId: string }>();
  const { data: deviceSnapshot, isLoading } = useGetDeviceSnapshot(deviceId);

  return (
    <Box>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
        <Typography sx={{ p: { xs: 2, sm: 0 }, mb: { xs: 0, sm: 'initial' } }} variant="h4" gutterBottom>
          {t('pages.dashboards.deviceLocation')}
        </Typography>
        {isLoading ? (
          <CircularProgress />
        ) : deviceSnapshot ? (
          <Box sx={{ height: { xs: '280px', sm: '500px' }, width: '100%' }}>
            <DeviceMap data={[deviceSnapshot]} />
          </Box>
        ) : (
          <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
        )}
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 } }}>
        <SensorDataContainer snapshot={deviceSnapshot} loading={isLoading} />
      </Paper>
    </Box>
  );
};
