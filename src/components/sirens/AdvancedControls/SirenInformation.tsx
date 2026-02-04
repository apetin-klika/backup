import { Paper, Typography, Stack, CircularProgress, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { InfoRow } from '../../common';
import type { DeviceSnapshot } from '../../devices/map/utils';
import { formatTimestamp } from '../../../utils/dateFormat';

interface SirenInformationProps {
  sirenTelemetry: DeviceSnapshot | null;
  isLoading?: boolean;
  commandProcessing?: boolean;
}

export const SirenInformation: React.FC<SirenInformationProps> = ({ sirenTelemetry, isLoading, commandProcessing }) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Typography variant="subtitle1">{t('pages.devices.siren.dashboard.info')}</Typography>
        {commandProcessing && <CircularProgress size={18} />}
      </Box>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          <InfoRow label={t('pages.devices.siren.dashboard.unitNumber')} value={sirenTelemetry?.sirenUnitNumber} />
          <InfoRow
            label={t('pages.devices.siren.dashboard.lastCommandDate')}
            value={formatTimestamp(sirenTelemetry?.sirenTimestamp)}
          />
          <InfoRow
            label={t('pages.devices.siren.dashboard.functionState')}
            value={sirenTelemetry?.sirenFunctionState}
          />
          <InfoRow label={t('pages.devices.siren.dashboard.connectionState')} value={sirenTelemetry?.sirenConnection} />
          <InfoRow label={t('pages.devices.siren.dashboard.unitType')} value={sirenTelemetry?.sirenUnitType} />
          <InfoRow label={t('pages.devices.siren.dashboard.sirenStatus')} value={sirenTelemetry?.sirenStatus} />
          <InfoRow label={t('pages.devices.siren.dashboard.lastCommand')} value={sirenTelemetry?.sirenCommand} />
          <InfoRow label={t('pages.devices.siren.dashboard.rawResponse')} value={sirenTelemetry?.sirenRawResponse} />
        </Stack>
      )}
    </Paper>
  );
};
