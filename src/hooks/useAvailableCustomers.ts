import { useEffect, useMemo } from 'react';
import { useLazyGetCustomersForDropdownQuery } from '../store/api';
import { useRoleUtils } from './useRole';
import { useAppSelector } from '../store';

export const useAvailableCustomers = () => {
  const customers = useAppSelector((state) => state.customers.customers);
  const { canManageCustomers, role, isAuthenticated } = useRoleUtils();
  const [triggerGetCustomers, { data: tenantCustomers }] = useLazyGetCustomersForDropdownQuery();

  useEffect(() => {
    if (role === 'TENANT_ADMIN' && isAuthenticated) {
      triggerGetCustomers();
    }
  }, [role, isAuthenticated, triggerGetCustomers]);

  const availableCustomers = useMemo(() => {
    const customersMap = new Map<string, { id: string; title: string; label: string }>();

    // If user can manage customers and we have tenant customers data, use that
    if (canManageCustomers && tenantCustomers) {
      tenantCustomers.forEach((customer) => {
        customersMap.set(customer.id, {
          id: customer.id,
          title: customer.title,
          label: customer.title,
        });
      });
    }

    return Array.from(customersMap.values());
  }, [customers, canManageCustomers, tenantCustomers]);

  return { availableCustomers };
};
