import { Paper, Typography, Stack, CircularProgress, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { InfoRow } from '../../common';
import type { DeviceSnapshot } from '../../devices/map/utils';
import { formatTimestamp } from '../../../utils/dateFormat';

interface LightsInformationProps {
  lightsTelemetry: DeviceSnapshot | null;
  isLoading?: boolean;
  commandProcessing?: boolean;
}

export const LightsInformation: React.FC<LightsInformationProps> = ({
  lightsTelemetry,
  isLoading,
  commandProcessing,
}) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.info')}</Typography>
        {commandProcessing && <CircularProgress size={18} />}
      </Box>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.lastCommandDate')}
            value={formatTimestamp(lightsTelemetry?.lightsTimestamp)}
          />
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.connectionState')}
            value={lightsTelemetry?.lightConnection}
          />
          <InfoRow label={t('pages.devices.crossingLights.dashboard.status')} value={lightsTelemetry?.lightStatus} />
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.cyclingStatus')}
            value={lightsTelemetry?.relay2Status}
          />
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.lastCommand')}
            value={lightsTelemetry?.lastLightCommand}
          />
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.connection')}
            value={
              lightsTelemetry?.connection
                ? `${lightsTelemetry?.connection} to ${lightsTelemetry?.lastDeviceConnection}`
                : ''
            }
          />
          <InfoRow
            label={t('pages.devices.crossingLights.dashboard.errorStatus')}
            value={lightsTelemetry?.lightError}
          />
        </Stack>
      )}
    </Paper>
  );
};
