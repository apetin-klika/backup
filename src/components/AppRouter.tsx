import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { RoleProtectedRoute } from '../components/auth/RoleProtectedRoute';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { LoadingPage } from '../components/common/Loading';
import { ValidatedRoute } from '../components/common/ValidatedRoute';

// Lazy-loaded pages for bundle splitting
const HomePage = lazy(() => import('../pages/HomePage').then((m) => ({ default: m.HomePage })));
const TenantsPage = lazy(() => import('../pages/TenantsPage').then((m) => ({ default: m.TenantsPage })));
const CustomersPage = lazy(() => import('../pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const AlarmPage = lazy(() =>
  import('../pages/AlarmPage').then((m) => ({ default: m.AlarmPage })),
);
const CommandLogPage = lazy(() =>
  import('../pages/CommandLogPage').then((m) => ({ default: m.CommandLogPage })),
);
const DevicesPage = lazy(() => import('../pages/DevicesPage').then((m) => ({ default: m.DevicesPage })));
const DeviceCommandsPage = lazy(() =>
  import('../pages/DeviceCommandsPage').then((m) => ({ default: m.DeviceCommandsPage })),
);
const DeviceAlarmsPage = lazy(() => import('../pages/DeviceAlarmsPage').then((m) => ({ default: m.DeviceAlarmsPage })));
const DeviceTelemetryPage = lazy(() =>
  import('../pages/DeviceTelemetryPage').then((m) => ({ default: m.DeviceTelemetryPage })),
);
const DeviceAttributesPage = lazy(() =>
  import('../pages/DeviceAttributesPage').then((m) => ({ default: m.DeviceAttributesPage })),
);
const AlertSettingsPage = lazy(() =>
  import('../pages/AlertSettingsPage').then((m) => ({ default: m.AlertSettingsPage })),
);
const ExportsPage = lazy(() => import('../pages/ExportsPage').then((m) => ({ default: m.ExportsPage })));
const DeviceProfilesPage = lazy(() =>
  import('../pages/DeviceProfilesPage').then((m) => ({ default: m.DeviceProfilesPage })),
);
const UsersPage = lazy(() => import('../pages/UsersPage').then((m) => ({ default: m.UsersPage })));
const DashboardsPage = lazy(() => import('../pages/DashboardsPage').then((m) => ({ default: m.DashboardsPage })));
const AuditLogsPage = lazy(() => import('../pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));
const SitesPage = lazy(() => import('../pages/SitesPage').then((m) => ({ default: m.SitesPage })));
const DashboardDetailsPage = lazy(() => import('../pages/DashboardPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const NoAccessPage = lazy(() => import('../pages/NoAccessPage').then((m) => ({ default: m.NoAccessPage })));
const BaseDeviceDashboardPage = lazy(() =>
  import('../pages/BaseDeviceDashboardPage').then((m) => ({ default: m.BaseDeviceDashboardPage })),
);

export const AppRouter: React.FC = () => {
  return (
    <Router>
      <ProtectedRoute>
        <Layout>
          <ErrorBoundary>
            <Suspense fallback={<LoadingPage message="Loading..." />}>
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
                  path="/alarms"
                  element={
                    <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                      <AlarmPage />
                    </RoleProtectedRoute>
                  }
                />
                <Route
                  path="/command-log"
                  element={
                    <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                      <CommandLogPage />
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
                    <ValidatedRoute>
                      <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                        <DeviceCommandsPage />
                      </RoleProtectedRoute>
                    </ValidatedRoute>
                  }
                />
                <Route
                  path="/devices/:deviceId/alarms"
                  element={
                    <ValidatedRoute>
                      <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                        <DeviceAlarmsPage />
                      </RoleProtectedRoute>
                    </ValidatedRoute>
                  }
                />
                <Route
                  path="/devices/:deviceId/telemetry"
                  element={
                    <ValidatedRoute>
                      <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                        <DeviceTelemetryPage />
                      </RoleProtectedRoute>
                    </ValidatedRoute>
                  }
                />
                <Route
                  path="/devices/:deviceId/attributes"
                  element={
                    <ValidatedRoute>
                      <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                        <DeviceAttributesPage />
                      </RoleProtectedRoute>
                    </ValidatedRoute>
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
                    <ValidatedRoute>
                      <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                        <DashboardDetailsPage />
                      </RoleProtectedRoute>
                    </ValidatedRoute>
                  }
                />
                <Route
                  path="/dashboards/:id/devices/:deviceId"
                  element={
                    <ValidatedRoute>
                      <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                        <BaseDeviceDashboardPage />
                      </RoleProtectedRoute>
                    </ValidatedRoute>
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
                <Route
                  path="/sites"
                  element={
                    <RoleProtectedRoute allowedRoles={['TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER']}>
                      <SitesPage />
                    </RoleProtectedRoute>
                  }
                />
                <Route path="/no-access" element={<NoAccessPage />} />
                <Route path="/not-found" element={<NotFoundPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </Layout>
      </ProtectedRoute>
    </Router>
  );
};
