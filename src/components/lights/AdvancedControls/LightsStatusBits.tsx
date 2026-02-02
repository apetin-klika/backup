import { Paper, Typography, CircularProgress, Grid, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { isLightsBitActive, RELAY_COUNT } from '../constants';
import type { DeviceSnapshot } from '../../devices/map/utils';

interface LightsStatusBitsProps {
  lightsTelemetry: DeviceSnapshot | null;
  isLoading?: boolean;
  commandProcessing?: boolean;
}

export const LightsStatusBits: React.FC<LightsStatusBitsProps> = ({
  lightsTelemetry,
  isLoading,
  commandProcessing,
}) => {
  const { t } = useTranslation();

  const LIGHT_BITS = Array.from({ length: RELAY_COUNT }, (_, i) => ({
    label: t('pages.devices.crossingLights.dashboard.relay', { number: i + 1 }),
    bit: `relay${i + 1}Status`,
  }));

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.status')}</Typography>
        {commandProcessing && <CircularProgress size={18} />}
      </Box>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Grid container spacing={1}>
          {LIGHT_BITS.map(({ label, bit }) => (
            <Grid key={bit} size={{ xs: 6, sm: 4, md: 6, lg: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: lightsTelemetry && isLightsBitActive(lightsTelemetry, bit) ? '#4caf50' : '#e0e0e0',
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color:
                      lightsTelemetry && isLightsBitActive(lightsTelemetry, bit) ? 'text.primary' : 'text.secondary',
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
