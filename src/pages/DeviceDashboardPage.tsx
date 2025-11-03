import React, { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Typography, Box, Paper, Grid } from '@mui/material';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useGetDeviceSnapshot } from '../store/api/telemetryApi';
import { SensorDataContainer } from '../components/dashboards/SensorDataContainer';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { SignalStrength } from '../components/dashboards/SignalStrengthWidget';
import { CurrentTimeWidget } from '../components/dashboards/CurrentTimeWidget';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DeviceSensorCharts } from '../components/dashboards/charts/DeviceSensorCharts';
import { ElevationWidget } from '../components/dashboards/ElevationWidget';
import { ManualGpsWidget } from '../components/dashboards/ManualGpsWidget';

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
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box>
        <Grid container spacing={2} sx={{ mb: 2 }} alignItems={'stretch'}>
          <Grid size={{ xs: 12, md: 6, lg: 4 }} sx={{ maxWidth: 400 }}>
            <CurrentTimeWidget />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }} sx={{ maxWidth: 400 }}>
            <SignalStrength snapshot={memoizedDeviceSnapshot[0]} />
          </Grid>
        </Grid>
        <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
          <Typography sx={{ p: 1.5, mb: { xs: 0, sm: 'initial' } }} variant="h5" gutterBottom>
            {t('pages.dashboards.deviceLocation')}
          </Typography>
          <Box sx={{ height: { xs: '280px', md: '420px', xl: '500px' }, width: '100%' }}>
            <DeviceMap data={memoizedDeviceSnapshot} isLoading={isLoading} />
          </Box>
        </Paper>
        <DeviceSensorCharts deviceId={deviceId} snapshot={memoizedDeviceSnapshot[0]} />
        <Grid container spacing={2} sx={{ mb: 2 }} alignItems={'start'}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <ManualGpsWidget snapshot={memoizedDeviceSnapshot[0]} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <ElevationWidget />
          </Grid>
        </Grid>
        <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 } }}>
          <SensorDataContainer snapshot={memoizedDeviceSnapshot[0]} loading={isLoading} />
        </Paper>
      </Box>
    </LocalizationProvider>
  );
};
