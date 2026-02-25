import React, { lazy } from 'react';
import { useRole } from '../../hooks/useRole';
import type { ReactNode } from 'react';
import type { UserRole } from '../../types/auth';
const NoAccessPage = lazy(() => import('../../pages/NoAccessPage').then((m) => ({ default: m.NoAccessPage })));

interface RoleProtectedRouteProps {
  children: ReactNode;
  requiredPermissions?: string[];
  allowedRoles?: UserRole[];
}

/**
 * Component that protects routes based on user roles and permissions
 * Redirects to home page if user doesn't have access to the current route
 */
export const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({
  children,
  requiredPermissions,
  allowedRoles,
}) => {
  const rolePermissions = useRole();
  const { role, isAuthenticated } = rolePermissions;

  // If not authenticated, let ProtectedRoute handle it
  if (!isAuthenticated || !role) {
    return <>{children}</>;
  }

  // Check if user has access to current route
  const hasRouteAccess = () => {
    // If specific roles are defined for this route, check against them
    if (allowedRoles && allowedRoles.length > 0) {
      return allowedRoles.includes(role);
    }

    // If specific permissions are required, check them
    if (requiredPermissions && requiredPermissions.length > 0) {
      return requiredPermissions.every((permission) => {
        // Type assertion to access permission properties dynamically
        return rolePermissions[permission as keyof typeof rolePermissions] === true;
      });
    }

    // If no specific rules are defined, allow access
    return true;
  };

  // If user doesn't have access, redirect to no access page
  if (!hasRouteAccess()) {
    return <NoAccessPage />;
  }

  // User has access, render the protected content
  return <>{children}</>;
};
