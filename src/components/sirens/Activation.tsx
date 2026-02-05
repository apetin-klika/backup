import { Box, Button } from '@mui/material';
import { t } from 'i18next';
import { useSaveDeviceMutation } from '../../store/api';
import { useCallback } from 'react';
import type { SirenConfig, HWWSDeviceConfiguration } from '../../types/device';

interface SirenActivationProps {
  id: string;
  name: string;
  config: SirenConfig;
}

export const SirenActivation = ({ id, name, config }: SirenActivationProps) => {
  const [saveDevice, { isLoading: saveInProgress }] = useSaveDeviceMutation();

  const handleActivateSiren = useCallback(
    (state: boolean) => {
      // Build HWWSDeviceData from legacy config format (GPS is stored via telemetry, not here)
      const data: HWWSDeviceConfiguration = {
        sirenEnabled: state,
        primaryHost: config.primary.host,
        primaryPort: config.primary.port,
        // Include failover only if defined
        ...(config.failover && {
          failoverHost: config.failover.host,
          failoverPort: config.failover.port,
        }),
      };
      saveDevice({
        id,
        name,
        data,
      });
    },
    [id, name, config, saveDevice],
  );

  return (
    <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', md: 'flex-end' }, alignItems: 'center' }}>
      <Button
        variant="contained"
        color="error"
        size="small"
        onClick={() => handleActivateSiren(true)}
        disabled={saveInProgress}
      >
        {t('pages.devices.siren.dashboard.activateSiren')}
      </Button>
      <Button
        variant="outlined"
        color="error"
        size="small"
        onClick={() => handleActivateSiren(false)}
        disabled={saveInProgress}
      >
        {t('pages.devices.siren.dashboard.deactivateSiren')}
      </Button>
    </Box>
  );
};
