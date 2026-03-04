import React, { useMemo } from 'react';
import { Box, Paper, Grid, Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useGetDeviceSnapshots } from '../store/api/telemetryApi';
import { SensorDataContainer } from '../components/dashboards/SensorDataContainer';
import { SignalStrength } from '../components/dashboards/SignalStrengthWidget';
import { CurrentTimeWidget } from '../components/dashboards/CurrentTimeWidget';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DeviceSensorCharts } from '../components/dashboards/charts/DeviceSensorCharts';
import {
  DeviceComparisonProvider,
  useDeviceComparison,
} from '../components/dashboards/charts/DeviceComparisonProvider';
import type { BaseDeviceDashboardPageProps } from './BaseDeviceDashboardPage';
import { parseFloatMetric } from '../utils/parseFloatMetric';

type DeviceDashboardPageProps = BaseDeviceDashboardPageProps;

const DeviceDashboardPageContent: React.FC<DeviceDashboardPageProps> = ({ device, dashboard }) => {
  const { t } = useTranslation();

  const { comparisonDeviceIds, setComparisonDevices, canAddMoreDevices } = useDeviceComparison();

  // Fetch all devices from the dashboard
  const { data: deviceSnapshots, isLoading } = useGetDeviceSnapshots({
    skip: !dashboard,
    deviceProfileId: dashboard?.config?.filters.deviceProfileId,
    deviceType: dashboard?.config?.filters.deviceType,
    assignedCustomers: dashboard?.assignedCustomers,
  });

  // Find the current device snapshot based on deviceId from URL
  const currentDeviceSnapshot = useMemo(
    () => deviceSnapshots?.find((availableDevice) => availableDevice.id === device.id),
    [deviceSnapshots, device.id],
  );

  // Check if current device has valid GPS coordinates
  const deviceHasGps = useMemo(() => {
    if (!currentDeviceSnapshot) return true; // Don't show warning while loading
    const lat = parseFloatMetric(currentDeviceSnapshot.lat);
    const lon = parseFloatMetric(currentDeviceSnapshot.lon);
    return lat != null && lon != null;
  }, [currentDeviceSnapshot]);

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
              data={deviceSnapshots || []}
              isLoading={isLoading}
              selectedDeviceId={device.id}
              comparisonDeviceIds={comparisonDeviceIds}
              onComparisonDeviceToggle={setComparisonDevices}
              canAddMoreDevices={canAddMoreDevices}
              deviceTypes={dashboard?.config?.filters.deviceType}
            />
          </Box>
        </Paper>
        <DeviceSensorCharts deviceId={device.id} snapshot={currentDeviceSnapshot} availableDevices={deviceSnapshots} />
        <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 } }}>
          <SensorDataContainer snapshot={currentDeviceSnapshot} loading={isLoading} deviceType={device.type} />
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
