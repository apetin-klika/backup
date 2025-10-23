import { useEffect } from 'react';
import { useLazyGetDeviceProfilesForDropdownQuery } from '../store/api';
import { useRoleUtils } from './useRole';

export const useAvailableDeviceProfiles = () => {
  const { role, isAuthenticated } = useRoleUtils();
  const [triggerGetDeviceProfiles, { data: deviceProfiles }] = useLazyGetDeviceProfilesForDropdownQuery();

  useEffect(() => {
    if (role === 'TENANT_ADMIN' && isAuthenticated) {
      triggerGetDeviceProfiles();
    }
  }, [role, isAuthenticated, triggerGetDeviceProfiles]);

  return { availableDeviceProfiles: deviceProfiles || [] };
};
