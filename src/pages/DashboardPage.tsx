import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { Box, CircularProgress, Typography } from '@mui/material';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useLazyGetLatestTelemetryForDevicesQuery } from '../store/api/telemetryApi';

const DashboardDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: dashboard, isLoading: dashboardLoading } = useGetDashboardByIdQuery(id!);

  const [
    fetchTelemetryForDevices,
    { data: telemetryData, isLoading: telemetryLoading, isFetching: telemetryFetching },
  ] = useLazyGetLatestTelemetryForDevicesQuery({});

  useEffect(() => {
    if (dashboard) {
      fetchTelemetryForDevices(
        {
          deviceProfileId: dashboard?.config?.filters.deviceProfileId,
          customerIds: dashboard?.assignedCustomers?.map((c) => c.id),
        },
        false,
      );
    }
  }, [dashboard, fetchTelemetryForDevices]);

  return (
    <Box sx={{ p: 2 }}>
      {dashboardLoading ? (
        <Typography>Loading...</Typography>
      ) : dashboard ? (
        <>
          <Typography variant="h5" gutterBottom>
            {dashboard.title}
          </Typography>
          <Typography variant="body1" color="text.secondary" gutterBottom>
            {dashboard.description}
          </Typography>
          <Box sx={{ height: 500, mt: 2 }}>
            {telemetryLoading || telemetryFetching ? (
              <CircularProgress />
            ) : telemetryData ? (
              <DeviceMap data={telemetryData.data} />
            ) : (
              <Typography color="error">No telemetry data found</Typography>
            )}
          </Box>
        </>
      ) : (
        <Typography color="error">Dashboard not found</Typography>
      )}
    </Box>
  );
};

export default DashboardDetailsPage;
