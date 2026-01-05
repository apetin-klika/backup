import { Box, Button } from '@mui/material';
import { t } from 'i18next';
import { useSaveDeviceMutation } from '../../store/api';
import { useCallback } from 'react';
import type { SirenConfig } from '../../types/device';

interface SirenActivationProps {
  id: string;
  name: string;
  config: SirenConfig;
}

export const SirenActivation = ({ id, name, config }: SirenActivationProps) => {
  const [saveDevice, { isLoading: saveInProgress }] = useSaveDeviceMutation();

  const handleActivateSiren = useCallback(
    (state: boolean) => {
      saveDevice({
        id,
        name,
        sirenConfig: {
          ...config,
          enabled: state,
        },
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
