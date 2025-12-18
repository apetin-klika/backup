import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { RoleProtectedRoute } from '../components/auth/RoleProtectedRoute';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { HomePage } from '../pages/HomePage';
import { TenantsPage } from '../pages/TenantsPage';
import { CustomersPage } from '../pages/CustomersPage';
import { CustomerAlarmsPage } from '../pages/CustomerAlarmsPage';
import { DevicesPage } from '../pages/DevicesPage';
import { DeviceCommandsPage } from '../pages/DeviceCommandsPage';
import { DeviceAlarmsPage } from '../pages/DeviceAlarmsPage';
import { DeviceTelemetryPage } from '../pages/DeviceTelemetryPage';
import { DeviceAttributesPage } from '../pages/DeviceAttributesPage';
import { AlertSettingsPage } from '../pages/AlertSettingsPage';
import { ExportsPage } from '../pages/ExportsPage';
import { DeviceProfilesPage } from '../pages/DeviceProfilesPage';
import { UsersPage } from '../pages/UsersPage';
import { DashboardsPage } from '../pages/DashboardsPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';
import DashboardDetailsPage from '../pages/DashboardPage';
import { DeviceDashboardPage } from '../pages/DeviceDashboardPage';
import { SirenDashboardPage } from '../pages/SirenDashboardPage';
import { CrossingLightsDashboardPage } from '../pages/CrossingLightsDashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const AppRouter: React.FC = () => {
  return (
    <Router>
      <ProtectedRoute>
        <Layout>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/tenants"
                element={
                  <RoleProtectedRoute allowedRoles={['SYS_ADMIN']}>
                    <TenantsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/customers"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <CustomersPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/customers/:customerId/alarms"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <CustomerAlarmsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/devices"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DevicesPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/devices/:deviceId/commands"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DeviceCommandsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/devices/:deviceId/alarms"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DeviceAlarmsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/devices/:deviceId/telemetry"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DeviceTelemetryPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/devices/:deviceId/attributes"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DeviceAttributesPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/device-profiles"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <DeviceProfilesPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/alert-settings"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER']}>
                    <AlertSettingsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/exports"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <ExportsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <RoleProtectedRoute allowedRoles={['SYS_ADMIN', 'TENANT_ADMIN', 'CUSTOMER_MANAGER']}>
                    <UsersPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/dashboards"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DashboardsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/dashboards/:id"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DashboardDetailsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/dashboards/:id/devices/:deviceId"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <DeviceDashboardPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/dashboards/:id/devices/:deviceId/siren"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <SirenDashboardPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/dashboards/:id/devices/:deviceId/crossing-lights"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                    <CrossingLightsDashboardPage />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <RoleProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <AuditLogsPage />
                  </RoleProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </ErrorBoundary>
        </Layout>
      </ProtectedRoute>
    </Router>
  );
};
