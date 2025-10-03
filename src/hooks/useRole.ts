import { useMemo } from 'react';
import { useAppSelector } from '../store';
import type { UserRole } from '../types/auth';

// Re-export UserRole type for convenience
export type { UserRole } from '../types/auth';

export interface RolePermissions {
  // System Admin permissions
  canAccessAllTenants: boolean;
  canManageUsers: boolean;
  canManageSystem: boolean;

  // Tenant Admin permissions
  canManageTenant: boolean;
  canManageCustomers: boolean;
  canViewTenantData: boolean;

  // Customer User permissions
  canViewCustomerData: boolean;
  canManageOwnData: boolean;

  // Common permissions
  isAuthenticated: boolean;
  role: UserRole | undefined;
  tenantId: string | undefined;
  customerId: string | undefined;
}

/**
 * Hook to get user role and permissions
 */
export const useRole = (): RolePermissions => {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const permissions = useMemo((): RolePermissions => {
    const role = user?.role;
    const tenantId = user?.tenantId;
    const customerId = user?.customerId;

    // If not authenticated, return default permissions
    if (!isAuthenticated || !user) {
      return {
        canAccessAllTenants: false,
        canManageUsers: false,
        canManageSystem: false,
        canManageTenant: false,
        canManageCustomers: false,
        canViewTenantData: false,
        canViewCustomerData: false,
        canManageOwnData: false,
        isAuthenticated: false,
        role: undefined,
        tenantId: undefined,
        customerId: undefined,
      };
    }

    // Define permissions based on role
    switch (role) {
      case 'SYS_ADMIN':
        return {
          canAccessAllTenants: true,
          canManageUsers: true,
          canManageSystem: true,
          canManageTenant: true,
          canManageCustomers: false,
          canViewTenantData: true,
          canViewCustomerData: false,
          canManageOwnData: true,
          isAuthenticated: true,
          role,
          tenantId,
          customerId,
        };

      case 'TENANT_ADMIN':
        return {
          canAccessAllTenants: false,
          canManageUsers: true, // Within their tenant
          canManageSystem: false,
          canManageTenant: true,
          canManageCustomers: true, // Within their tenant
          canViewTenantData: true,
          canViewCustomerData: true, // Within their tenant
          canManageOwnData: true,
          isAuthenticated: true,
          role,
          tenantId,
          customerId,
        };

      case 'CUSTOMER_MANAGER':
        return {
          canAccessAllTenants: false,
          canManageUsers: true, // Within their customer
          canManageSystem: false,
          canManageTenant: false,
          canManageCustomers: false,
          canViewTenantData: false,
          canViewCustomerData: true, // Only their customer data
          canManageOwnData: true,
          isAuthenticated: true,
          role,
          tenantId,
          customerId,
        };

      case 'CUSTOMER_USER':
        return {
          canAccessAllTenants: false,
          canManageUsers: false,
          canManageSystem: false,
          canManageTenant: false,
          canManageCustomers: false,
          canViewTenantData: false,
          canViewCustomerData: true, // Only their customer data
          canManageOwnData: true,
          isAuthenticated: true,
          role,
          tenantId,
          customerId,
        };

      default:
        // Unknown role, treat as basic authenticated user
        return {
          canAccessAllTenants: false,
          canManageUsers: false,
          canManageSystem: false,
          canManageTenant: false,
          canManageCustomers: false,
          canViewTenantData: false,
          canViewCustomerData: false,
          canManageOwnData: true,
          isAuthenticated: true,
          role,
          tenantId,
          customerId,
        };
    }
  }, [user, isAuthenticated]);

  return permissions;
};

/**
 * Utility functions for role checking
 */
export const useRoleUtils = () => {
  const permissions = useRole();

  return {
    ...permissions,

    // Convenience methods for common role checks
    isSysAdmin: () => permissions.role === 'SYS_ADMIN',
    isTenantAdmin: () => permissions.role === 'TENANT_ADMIN',
    isCustomerManager: () => permissions.role === 'CUSTOMER_MANAGER',
    isCustomerUser: () => permissions.role === 'CUSTOMER_USER',

    // Permission-based checks
    hasRole: (requiredRoles: UserRole[]) => {
      return permissions.role ? requiredRoles.includes(permissions.role) : false;
    },

    hasAnyRole: (roles: UserRole[]) => {
      return permissions.role ? roles.includes(permissions.role) : false;
    },

    canAccessTenant: (tenantId?: string) => {
      if (permissions.canAccessAllTenants) return true;
      if (!tenantId || !permissions.tenantId) return false;
      return permissions.tenantId === tenantId;
    },

    canAccessCustomer: (customerId?: string) => {
      if (permissions.canAccessAllTenants) return true;
      if (!permissions.canViewCustomerData) return false;
      if (!customerId || !permissions.customerId) return false;
      return permissions.customerId === customerId;
    },
  };
};
