import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { Box, CircularProgress, Grid, Tab, Tabs, Typography } from '@mui/material';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useLazyGetLatestTelemetryForDevicesQuery } from '../store/api/telemetryApi';
import DeviceSnapshotsTable from '../components/devices/DeviceSnapshotsTable';
import { getDeviceSnapshot } from '../components/devices/map/utils';
import { useTranslation } from 'react-i18next';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { TabPanel } from '../components/common';
import DeviceScheduleManager from '../components/devices/DeviceScheduleManager';

const DashboardDetailsPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { data: dashboard, isLoading: dashboardLoading } = useGetDashboardByIdQuery(id!);

  const [value, setValue] = useState(0);

  const handleTabChange = useCallback((_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  }, []);

  const [
    fetchTelemetryForDevices,
    { data: telemetryData, isLoading: telemetryLoading, isFetching: telemetryFetching },
  ] = useLazyGetLatestTelemetryForDevicesQuery({});

  const deviceSnapshots = useMemo(() => telemetryData?.map(getDeviceSnapshot), [telemetryData]);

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

  useEffect(() => {
    if (dashboard && id && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id,
        name: dashboard.title,
        type: 'dashboard',
      });
    }

    return () => {
      if (id && breadcrumbContext) {
        breadcrumbContext.removeEntity(id);
      }
    };
  }, [dashboard?.title, id]);

  return (
    <Box sx={{ height: '100%', p: 2 }}>
      {dashboardLoading ? (
        <Typography>{t('common.loading')}...</Typography>
      ) : dashboard ? (
        <>
          <Typography variant="h5" gutterBottom>
            {dashboard.title}
          </Typography>
          <Typography variant="body1" color="text.secondary" gutterBottom>
            {dashboard.description}
          </Typography>
          <Box sx={{ height: '100%', mt: 2 }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={value} onChange={handleTabChange}>
                <Tab label={t('pages.dashboards.mapOverview')} />
                <Tab label={t('pages.dashboards.imageSchedule')} />
              </Tabs>
            </Box>
            <TabPanel value={value} index={0} sx={{ height: '100%' }}>
              {telemetryLoading || telemetryFetching ? (
                <CircularProgress />
              ) : deviceSnapshots ? (
                <Grid container spacing={2} sx={{ height: '100%' }}>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Box sx={{ height: { xs: '280px', sm: '100%' }, width: '100%' }}>
                      <DeviceMap data={deviceSnapshots} />
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <DeviceSnapshotsTable data={deviceSnapshots} />
                  </Grid>
                </Grid>
              ) : (
                <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
              )}
            </TabPanel>
            <TabPanel value={value} index={1} sx={{ height: '100%' }}>
              {telemetryLoading || telemetryFetching ? (
                <CircularProgress />
              ) : deviceSnapshots ? (
                <DeviceScheduleManager
                  snapshots={deviceSnapshots}
                  deviceProfileId={dashboard?.config?.filters.deviceProfileId}
                  customerIds={dashboard?.assignedCustomers?.map((c) => c.id)}
                />
              ) : (
                <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
              )}
            </TabPanel>
          </Box>
        </>
      ) : (
        <Typography color="error">{t('pages.dashboards.noDashboardFound')}</Typography>
      )}
    </Box>
  );
};

export default DashboardDetailsPage;
