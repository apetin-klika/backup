import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { HomePage } from '../pages/HomePage';
import { TenantsPage } from '../pages/TenantsPage';
import { CustomersPage } from '../pages/CustomersPage';
import { DevicesPage } from '../pages/DevicesPage';
import { DashboardsPage } from '../pages/DashboardsPage';
import DashboardDetailsPage from '../pages/DashboardPage';

export const AppRouter: React.FC = () => {
  return (
    <Router>
      <ProtectedRoute>
        <Layout>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/tenants" element={<TenantsPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/devices" element={<DevicesPage />} />
              <Route path="/dashboards" element={<DashboardsPage />} />
              <Route path="/dashboards/:id" element={<DashboardDetailsPage />} />
            </Routes>
          </ErrorBoundary>
        </Layout>
      </ProtectedRoute>
    </Router>
  );
};
