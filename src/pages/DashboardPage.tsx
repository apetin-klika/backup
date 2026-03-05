import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { Alert, Box, Grid, Tab, Tabs, Typography, useTheme } from '@mui/material';
import DeviceMap from '../components/devices/map/DeviceMap';
import { useGetDeviceSnapshots } from '../store/api/telemetryApi';
import DeviceSnapshotsTable from '../components/devices/DeviceSnapshotsTable';
import { useTranslation } from 'react-i18next';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { TabPanel } from '../components/common';
import DeviceScheduleManager from '../components/devices/DeviceScheduleManager';
import { useRoleUtils } from '../hooks/useRole';
import type { MapNavigation } from '../components/devices/map/useMapNavigation';

const DashboardDetailsPage: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id } = useParams<{ id: string }>();
  const { isCustomerUser } = useRoleUtils();
  const breadcrumbContext = useBreadcrumb();
  const { data: dashboard, isLoading: dashboardLoading } = useGetDashboardByIdQuery(id!);

  const [value, setValue] = useState(0);

  const mapNavigationRef = React.useRef<MapNavigation | null>(null);

  const handleTabChange = useCallback((_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  }, []);

  const { data: deviceSnapshots, isLoading: telemetryDataLoading } = useGetDeviceSnapshots({
    skip: !dashboard,
    deviceProfileId: dashboard?.config?.filters.deviceProfileId,
    deviceType: dashboard?.config?.filters.deviceType,
    assignedCustomers: dashboard?.assignedCustomers,
  });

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

  const handleUpdateMapNavigation = useCallback((navigation: MapNavigation) => {
    mapNavigationRef.current = navigation;
  }, []);

  const noTelemetryData = !telemetryDataLoading && deviceSnapshots?.length === 0;
  const hasTelemetryData = deviceSnapshots && deviceSnapshots.length > 0;
  const hasAccessToImageSchedule = !isCustomerUser() && dashboard?.config?.filters.deviceType.includes('AWARE');

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {dashboardLoading ? (
        <Typography>{t('common.loading')}...</Typography>
      ) : dashboard ? (
        <>
          {noTelemetryData && (
            <Alert severity="error" sx={{ border: `1px solid ${theme.palette.error.main}` }}>
              {t('pages.dashboards.noDevices')}
            </Alert>
          )}

          {hasTelemetryData && (
            <>
              <Typography variant="h5" gutterBottom>
                {dashboard.title}
              </Typography>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                {dashboard.description}
              </Typography>
            </>
          )}

          <Box sx={{ height: '100%', mt: 2, display: 'flex', flexDirection: 'column' }}>
            {(hasTelemetryData || telemetryDataLoading) && (
              <>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                  <Tabs value={value} onChange={handleTabChange}>
                    <Tab label={t('pages.dashboards.mapOverview')} />
                    {hasAccessToImageSchedule && <Tab label={t('pages.dashboards.imageSchedule')} />}
                  </Tabs>
                </Box>
                <TabPanel value={value} index={0} sx={{ height: '100%' }}>
                  <Grid container spacing={2} sx={{ height: { xs: 'auto', sm: '100%' } }}>
                    <Grid size={{ xs: 12, lg: 7 }}>
                      <Box sx={{ height: { xs: '280px', sm: '400px', lg: '100%' }, width: '100%' }}>
                        <DeviceMap
                          data={deviceSnapshots || []}
                          isLoading={telemetryDataLoading}
                          onMapNavigationChange={handleUpdateMapNavigation}
                          deviceTypes={dashboard?.config?.filters.deviceType}
                        />
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, lg: 5 }}>
                      <DeviceSnapshotsTable
                        data={deviceSnapshots || []}
                        isLoading={telemetryDataLoading}
                        mapNavigationRef={mapNavigationRef}
                      />
                    </Grid>
                  </Grid>
                </TabPanel>
                {hasAccessToImageSchedule && (
                  <TabPanel value={value} index={1} sx={{ height: '100%' }}>
                    <DeviceScheduleManager
                      snapshots={deviceSnapshots || []}
                      deviceProfileId={dashboard?.config?.filters.deviceProfileId}
                      customerIds={dashboard?.assignedCustomers?.map((c) => c.id)}
                      telemetryDataLoading={telemetryDataLoading}
                    />
                  </TabPanel>
                )}
              </>
            )}
          </Box>
        </>
      ) : (
        <Typography color="error">{t('pages.dashboards.noDashboardFound')}</Typography>
      )}
    </Box>
  );
};

export default DashboardDetailsPage;
