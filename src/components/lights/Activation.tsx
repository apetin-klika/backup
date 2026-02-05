import { Box, Button } from '@mui/material';
import { t } from 'i18next';
import { useSaveDeviceMutation } from '../../store/api';
import { useCallback } from 'react';
import type { LightsConfig, LWCDeviceConfiguration } from '../../types/device';

interface LightsActivationProps {
  id: string;
  name: string;
  config: LightsConfig;
}

export const LightsActivation = ({ id, name, config }: LightsActivationProps) => {
  const [saveDevice, { isLoading: saveInProgress }] = useSaveDeviceMutation();

  const handleActivateLights = useCallback(
    (state: boolean) => {
      // Build LWCDeviceData from legacy config format (GPS is stored via telemetry, not here)
      const data: LWCDeviceConfiguration = {
        lightsEnabled: state,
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
        onClick={() => handleActivateLights(true)}
        disabled={saveInProgress}
      >
        {t('pages.devices.crossingLights.dashboard.activateLights')}
      </Button>
      <Button
        variant="outlined"
        color="error"
        size="small"
        onClick={() => handleActivateLights(false)}
        disabled={saveInProgress}
      >
        {t('pages.devices.crossingLights.dashboard.deactivateLights')}
      </Button>
    </Box>
  );
};
