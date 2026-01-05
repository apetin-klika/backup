import { Paper, Typography, Grid, Box, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SIREN_BITS, isSirenBitActive } from '../constants';
import type { DeviceSnapshot } from '../../devices/map/utils';

interface SirenStatusBitsProps {
  sirenTelemetry: DeviceSnapshot | null;
  isLoading?: boolean;
}

export const SirenStatusBits: React.FC<SirenStatusBitsProps> = ({ sirenTelemetry, isLoading }) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
        {t('pages.devices.siren.dashboard.status')}
      </Typography>

      {isLoading ? (
        <CircularProgress />
      ) : (
        <Grid container spacing={1}>
          {SIREN_BITS.map((bit) => (
            <Grid key={bit} size={{ xs: 6, sm: 4, md: 6, lg: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: sirenTelemetry && isSirenBitActive(sirenTelemetry, bit) ? '#4caf50' : '#e0e0e0',
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color: sirenTelemetry && isSirenBitActive(sirenTelemetry, bit) ? 'text.primary' : 'text.secondary',
                    fontSize: '0.75rem',
                    lineHeight: 1.2,
                  }}
                >
                  {bit}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      )}
    </Paper>
  );
};
