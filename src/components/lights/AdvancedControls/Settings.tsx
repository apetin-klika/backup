import { Paper, Box, Typography, Stack, CircularProgress } from '@mui/material';
import { InfoRow } from '../../common';
import type { LightsConfig } from '../../../types/device';
import { useTranslation } from 'react-i18next';
import { EditLightsSettingsButton } from './EditSettingsButton';

interface LightsSettingsProps {
  lightsConfig: LightsConfig | null;
  onEditSettings: () => void;
  isLoading?: boolean;
}

export const LightsSettings: React.FC<LightsSettingsProps> = ({ lightsConfig, onEditSettings, isLoading }) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.settings')}</Typography>
        <EditLightsSettingsButton onClick={onEditSettings} disabled={isLoading} />
      </Box>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Stack spacing={0.5}>
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.lightsEnabled')}
            value={lightsConfig?.enabled ? t('common.yes') : t('common.no')}
          />
          <InfoRow label={t('pages.devices.crossingLights.primaryHost')} value={lightsConfig?.primary?.host} />
          <InfoRow label={t('pages.devices.crossingLights.primaryPort')} value={lightsConfig?.primary?.port} />
          <InfoRow label={t('pages.devices.crossingLights.failoverHost')} value={lightsConfig?.failover?.host} />
          <InfoRow label={t('pages.devices.crossingLights.failoverPort')} value={lightsConfig?.failover?.port} />
        </Stack>
      )}
    </Paper>
  );
};
