import { Paper, Box, Typography, Stack, CircularProgress } from '@mui/material';
import { InfoRow } from '../../common';
import type { SirenConfig } from '../../../types/device';
import { useTranslation } from 'react-i18next';
import { EditSirenSettingsButton } from './EditSettingsButton';

interface SirenSettingsProps {
  sirenConfig: SirenConfig | null;
  onEditSettings: () => void;
  isLoading?: boolean;
}

export const SirenSettings: React.FC<SirenSettingsProps> = ({ sirenConfig, onEditSettings, isLoading }) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle1">{t('pages.devices.siren.dashboard.settings')}</Typography>
        <EditSirenSettingsButton onClick={onEditSettings} disabled={isLoading} />
      </Box>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Stack spacing={0.5}>
          <InfoRow
            label={t('pages.devices.siren.dashboard.sirenEnabled')}
            value={sirenConfig?.enabled ? t('common.yes') : t('common.no')}
          />
          <InfoRow label={t('pages.devices.siren.primaryHost')} value={sirenConfig?.primary?.host} />
          <InfoRow label={t('pages.devices.siren.primaryPort')} value={sirenConfig?.primary?.port} />
          <InfoRow label={t('pages.devices.siren.failoverHost')} value={sirenConfig?.failover?.host} />
          <InfoRow label={t('pages.devices.siren.failoverPort')} value={sirenConfig?.failover?.port} />
        </Stack>
      )}
    </Paper>
  );
};
