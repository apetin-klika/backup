import React from 'react';
import { Typography, Paper, Box, Card, CardContent } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../store';
import { useRoleUtils } from '../hooks/useRole';
import { useGetDevicesQuery, useGetTenantsQuery, useGetTenantCustomersQuery } from '../store/api';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const { role, isTenantAdmin, isSysAdmin } = useRoleUtils();

  // Get data based on user role
  const { data: devicesData } = useGetDevicesQuery(
    { page: 1, limit: 100 }, 
    { skip: !role || isSysAdmin() } // Skip for SYS_ADMIN since they don't have access to devices
  );
  const { data: tenantsData } = useGetTenantsQuery({}, { skip: !isSysAdmin() });
  const { data: tenantCustomers } = useGetTenantCustomersQuery(
    {
      page: 1,
      limit: 100,
    },
    { skip: !isTenantAdmin() },
  );

  // TODO: REWRITE! This is just a mockup to show some data on the demo. Should use propper API calls for counts.
  // Get counts from API (for TENANT_ADMIN and CUSTOMER_USER)
  const devicesCount = isSysAdmin() ? 0 : devicesData?.totalElements || 0; // Use total count across all pages

  const tenantsCount = isSysAdmin()
    ? tenantsData?.totalElements || 0 // Use total count from API data for SYS_ADMIN
    : useAppSelector((state) => state.tenants.tenants.length);

  const customersCount = isTenantAdmin()
    ? tenantCustomers?.length || 0
    : useAppSelector((state) => state.customers.customers.length);

  // Calculate data points (mock calculation - could be actual sensor readings)
  const dataPointsCount = devicesCount * 24;

  const renderCards = () => {
    if (isTenantAdmin()) {
      // TENANT_ADMIN sees: Total Devices, Total Customers, Data Points, System Status
      return (
        <>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                {t('pages.home.totalDevices')}
              </Typography>
              <Typography variant="h3" color="primary" gutterBottom>
                {devicesCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('pages.home.activeFloodSensors')}
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                {t('pages.home.totalCustomers')}
              </Typography>
              <Typography variant="h3" color="primary" gutterBottom>
                {customersCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('pages.home.registeredCustomerAccounts')}
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                {t('pages.home.dataPoints')}
              </Typography>
              <Typography variant="h3" color="primary" gutterBottom>
                {dataPointsCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('pages.home.sensorReadingsToday')}
              </Typography>
            </CardContent>
          </Card>
        </>
      );
    }

    if (isSysAdmin()) {
      // SYS_ADMIN sees: Active Tenants, System Status
      return (
        <>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                {t('pages.home.activeTenants')}
              </Typography>
              <Typography variant="h3" color="primary" gutterBottom>
                {tenantsCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('pages.home.organizationsUsingPlatform')}
              </Typography>
            </CardContent>
          </Card>
        </>
      );
    }

    // CUSTOMER_USER sees: Total Devices, Data Points, System Status
    return (
      <>
        <Card>
          <CardContent>
            <Typography variant="h6" component="h2" gutterBottom>
              {t('pages.home.totalDevices')}
            </Typography>
            <Typography variant="h3" color="primary" gutterBottom>
              {devicesCount}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('pages.home.activeFloodSensors')}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" component="h2" gutterBottom>
              {t('pages.home.dataPoints')}
            </Typography>
            <Typography variant="h3" color="primary" gutterBottom>
              {dataPointsCount}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('pages.home.sensorReadingsToday')}
            </Typography>
          </CardContent>
        </Card>
      </>
    );
  };

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
        {t('pages.home.title')}
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        {t('pages.home.subtitle')}
      </Typography>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 3, mb: 3 }}>
        {renderCards()}
      </Box>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          {t('pages.home.systemStatus')}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {t('pages.home.systemStatusMessage')}
        </Typography>
      </Paper>
    </Box>
  );
};
