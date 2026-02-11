import React, { useEffect, useMemo } from 'react';
import { Box, Paper, Grid, Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useLazyGetLatestTelemetryForDevicesQuery } from '../store/api/telemetryApi';
import { SensorDataContainer } from '../components/dashboards/SensorDataContainer';
import { SignalStrength } from '../components/dashboards/SignalStrengthWidget';
import { CurrentTimeWidget } from '../components/dashboards/CurrentTimeWidget';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DeviceSensorCharts } from '../components/dashboards/charts/DeviceSensorCharts';
import { getDeviceSnapshot } from '../components/devices/map/utils';
import {
  DeviceComparisonProvider,
  useDeviceComparison,
} from '../components/dashboards/charts/DeviceComparisonProvider';
import type { BaseDeviceDashboardPageProps } from './BaseDeviceDashboardPage';

type DeviceDashboardPageProps = BaseDeviceDashboardPageProps;

const DeviceDashboardPageContent: React.FC<DeviceDashboardPageProps> = ({ device, dashboard }) => {
  const { t } = useTranslation();

  const { comparisonDeviceIds, setComparisonDevices, canAddMoreDevices } = useDeviceComparison();

  // Fetch all devices from the dashboard
  const [fetchTelemetryForDevices, { data: telemetryData, isLoading }] = useLazyGetLatestTelemetryForDevicesQuery({});

  const availableDevices = useMemo(() => telemetryData?.map(getDeviceSnapshot) || [], [telemetryData]);

  // Find the current device snapshot based on deviceId from URL
  const currentDeviceSnapshot = useMemo(
    () => availableDevices.find((availableDevice) => availableDevice.id === device.id),
    [availableDevices, device.id],
  );

  // Check if current device has valid GPS coordinates
  const deviceHasGps = useMemo(() => {
    if (!currentDeviceSnapshot) return true; // Don't show warning while loading
    const lat = Number(currentDeviceSnapshot.lat);
    const lon = Number(currentDeviceSnapshot.lon);
    return !isNaN(lat) && !isNaN(lon);
  }, [currentDeviceSnapshot]);

  useEffect(() => {
    if (dashboard) {
      fetchTelemetryForDevices(
        {
          deviceProfileId: dashboard?.config?.filters.deviceProfileId,
          deviceTypes: dashboard?.config?.filters.deviceType,
          customerIds: dashboard?.assignedCustomers?.map((c) => c.id),
        },
        false,
      );
    }
  }, [dashboard, fetchTelemetryForDevices]);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box>
        <Grid container spacing={1} sx={{ mb: 1 }} alignItems={'stretch'}>
          <Grid size={{ xs: 12, md: 6, lg: 4 }} sx={{ maxWidth: 400 }}>
            <CurrentTimeWidget />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }} sx={{ maxWidth: 400 }}>
            <SignalStrength snapshot={currentDeviceSnapshot} />
          </Grid>
        </Grid>
        <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 1 }}>
          {!deviceHasGps && (
            <Alert severity="info" sx={{ mb: 1 }}>
              {t('pages.dashboards.deviceNoGpsData')}
            </Alert>
          )}
          <Box sx={{ height: { xs: '280px', md: '420px', xl: '500px' }, width: '100%' }}>
            <DeviceMap
              data={availableDevices}
              isLoading={isLoading}
              selectedDeviceId={device.id}
              comparisonDeviceIds={comparisonDeviceIds}
              onComparisonDeviceToggle={setComparisonDevices}
              canAddMoreDevices={canAddMoreDevices}
            />
          </Box>
        </Paper>
        <DeviceSensorCharts deviceId={device.id} snapshot={currentDeviceSnapshot} availableDevices={availableDevices} />
        <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 } }}>
          <SensorDataContainer snapshot={currentDeviceSnapshot} loading={isLoading} />
        </Paper>
      </Box>
    </LocalizationProvider>
  );
};

export const DeviceDashboardPage: React.FC<DeviceDashboardPageProps> = (props) => {
  return (
    <DeviceComparisonProvider primaryDeviceId={props.device.id} maxComparisonDevices={5}>
      <DeviceDashboardPageContent {...props} />
    </DeviceComparisonProvider>
  );
};
