import React, { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Typography, Box, Paper, CircularProgress } from '@mui/material';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useGetDeviceSnapshot } from '../store/api/telemetryApi';
import { SensorDataContainer } from '../components/dashboards/SensorDataContainer';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';

export const DeviceDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId: string }>();
  const { data: dashboard } = useGetDashboardByIdQuery(dashboardId!);
  const { data: deviceSnapshot, isLoading } = useGetDeviceSnapshot(deviceId);
  const memoizedDeviceSnapshot = useMemo(() => (deviceSnapshot ? [deviceSnapshot] : []), [deviceSnapshot]);
  const breadcrumbContext = useBreadcrumb();

  useEffect(() => {
    if (dashboard && dashboardId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: dashboardId,
        name: dashboard.title,
        type: 'dashboard',
      });
    }

    return () => {
      if (dashboardId && breadcrumbContext) {
        breadcrumbContext.removeEntity(dashboardId);
      }
    };
  }, [dashboard, dashboardId]);

  useEffect(() => {
    if (deviceSnapshot && deviceId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: deviceId,
        name: deviceSnapshot.name,
        type: 'device',
      });
    }

    return () => {
      if (deviceId && breadcrumbContext) {
        breadcrumbContext.removeEntity(deviceId);
      }
    };
  }, [deviceSnapshot, deviceId]);

  return (
    <Box>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
        <Typography sx={{ p: { xs: 2, sm: 0 }, mb: { xs: 0, sm: 'initial' } }} variant="h4" gutterBottom>
          {t('pages.dashboards.deviceLocation')}
        </Typography>
        {isLoading ? (
          <CircularProgress />
        ) : memoizedDeviceSnapshot ? (
          <Box sx={{ height: { xs: '280px', sm: '500px' }, width: '100%' }}>
            <DeviceMap data={memoizedDeviceSnapshot} />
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
