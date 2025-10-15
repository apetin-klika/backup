import React from 'react';
import { Typography, Paper, Box, Card, CardContent } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useRoleUtils } from '../hooks/useRole';
import { useGetDevicesQuery, useGetTenantsQuery, useGetTenantCustomersQuery, useGetUsersQuery } from '../store/api';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const { role, isTenantAdmin, isSysAdmin, isCustomerManager, isCustomerUser } = useRoleUtils();

  // Get data based on user role - we need only element count, that is stored in `totalElements` so limit to 1
  const { data: devicesData } = useGetDevicesQuery(
    { page: 1, limit: 1 },
    { skip: !role || isSysAdmin() }, // Skip for SYS_ADMIN since they don't have access to devices
  );
  const { data: tenantsData } = useGetTenantsQuery({}, { skip: !isSysAdmin() });
  const { data: tenantCustomers } = useGetTenantCustomersQuery(
    {
      page: 1,
      limit: 1,
    },
    { skip: !isTenantAdmin() },
  );

  const { data: usersData } = useGetUsersQuery(
    { page: 1, limit: 1 },
    { skip: !role || isCustomerUser() } // Skip for CUSTOMER_USER since they don't have access to users
  );

  // Get counts from API (for TENANT_ADMIN and CUSTOMER_USER)
  const tenantsCount = isSysAdmin() ? tenantsData?.totalElements || 0 : 0;
  const customersCount = isTenantAdmin() ? tenantCustomers?.length || 0 : 0;
  const usersCount = !isCustomerUser() ? usersData?.totalElements || 0 : 0;
  const devicesCount = isSysAdmin() ? 0 : devicesData?.totalElements || 0;  

  const renderCard = (title: string, count: number, description: string) => () => (
    <Card>
      <CardContent>
        <Typography variant="h6" component="h2" gutterBottom>
          {title}
        </Typography>
        <Typography variant="h3" color="primary" gutterBottom>
          {count}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </CardContent>
    </Card>
  );

  const renderTenantsCard = renderCard(
    t('pages.home.activeTenants'),
    tenantsCount,
    t('pages.home.organizationsUsingPlatform')
  );

  const renderCustomersCard = renderCard(
    t('pages.home.totalCustomers'),
    customersCount,
    t('pages.home.registeredCustomerAccounts')
  );
  
  const renderDevicesCard = renderCard(
    t('pages.home.totalDevices'),
    devicesCount,
    t('pages.home.activeFloodSensors')
  );

  const renderUsersCard = renderCard(
    t('pages.home.totalUsers'),
    usersCount,
    t('pages.home.registeredUserAccounts')
  );
  

  const renderCards = () => {
    if (isSysAdmin()) {
      return <>{renderTenantsCard()}</>;
    }

    if (isTenantAdmin()) {
      return (
        <>
          {renderCustomersCard()}
          {renderDevicesCard()}
          {renderUsersCard()}
        </>
      );
    }

    if (isCustomerManager()) {
      return (
        <>
          {renderUsersCard()}
          {renderDevicesCard()}
        </>
      );
    }

    if (isCustomerUser()) {
      return <>{renderDevicesCard()}</>;
    }

    return null;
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
