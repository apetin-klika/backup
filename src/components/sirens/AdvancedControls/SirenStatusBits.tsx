import { Paper, Typography, Grid, Box, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { isSirenBitGreenOrOk } from '../constants';
import type { DeviceSnapshot } from '../../devices/map/utils';

interface SirenStatusBitsProps {
  sirenTelemetry: DeviceSnapshot | null;
  isLoading?: boolean;
  commandProcessing?: boolean;
}

export const SirenStatusBits: React.FC<SirenStatusBitsProps> = ({ sirenTelemetry, isLoading, commandProcessing }) => {
  const { t } = useTranslation();

  const sirenBits = [
    ...Array.from({ length: 12 }, (_, i) => ({
      key: `sirenAmplifier${i + 1}`,
      label: `Amp ${i + 1}`,
    })),
    {
      key: 'sirenBattery',
      label: t('pages.devices.siren.dashboard.batteryGood'),
    },
    {
      key: 'sirenMasterCurrent',
      label: t('pages.devices.siren.dashboard.masterCurrent'),
    },
    {
      key: 'sirenAudioB',
      label: t('pages.devices.siren.dashboard.signalB'),
    },
    {
      key: 'sirenAudioA',
      label: t('pages.devices.siren.dashboard.signalA'),
    },
    {
      key: 'sirenIntrusion',
      label: t('pages.devices.siren.dashboard.panelIntrusion'),
    },
    {
      key: 'sirenSpareInput',
      label: t('pages.devices.siren.dashboard.spareInput'),
    },
    {
      key: 'sirenAcPower',
      label: t('pages.devices.siren.dashboard.acPower'),
    },
    {
      key: 'sirenCharger',
      label: t('pages.devices.siren.dashboard.chargerActive'),
    },
    {
      key: 'sirenRotation',
      label: t('pages.devices.siren.dashboard.rotationOccurred'),
    },
    {
      key: 'sirenFalseAlarm',
      label: t('pages.devices.siren.dashboard.falseAlarm'),
    },
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Typography variant="subtitle1">{t('pages.devices.siren.dashboard.status')}</Typography>
        {commandProcessing && <CircularProgress size={18} />}
      </Box>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Grid container spacing={1}>
          {sirenBits.map(({ key, label }) => (
            <Grid key={key} size={{ xs: 6, sm: 4, md: 6, lg: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: sirenTelemetry && isSirenBitGreenOrOk(sirenTelemetry, key) ? '#4caf50' : '#e0e0e0',
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color: sirenTelemetry && isSirenBitGreenOrOk(sirenTelemetry, key) ? 'text.primary' : 'text.secondary',
                    fontSize: '0.75rem',
                    lineHeight: 1.2,
                  }}
                >
                  {label}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      )}
    </Paper>
  );
};
