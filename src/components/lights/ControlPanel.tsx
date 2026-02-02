import { Paper, Grid, Box, Typography, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { DeviceSnapshot } from '../devices/map/utils';
import type { LightsConfig } from '../../types/device';
import { EditLightsSettingsButton } from './AdvancedControls/EditSettingsButton';

interface LightsControlPanelProps {
  config: LightsConfig | null;
  lightsTelemetry?: DeviceSnapshot;
  onEditSettings: () => void;
  commandInProgress?: boolean;
}

export const LightsControlPanel: React.FC<LightsControlPanelProps> = ({
  config,
  lightsTelemetry,
  onEditSettings,
  commandInProgress,
}) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Grid container spacing={2} alignItems="center">
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {t('pages.devices.crossingLights.dashboard.unitStatus')}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  bgcolor: config?.enabled ? '#4caf50' : '#e0e0e0',
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {config?.enabled ? t('common.on') : t('common.off')}
              </Typography>
              <EditLightsSettingsButton onClick={onEditSettings} />
            </Box>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {t('pages.devices.crossingLights.dashboard.lightMode')}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  bgcolor: lightsTelemetry?.relay2Status === 'Cycling' ? '#ff9800' : '#e0e0e0',
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {lightsTelemetry?.relay2Status === 'Cycling'
                  ? t('pages.devices.crossingLights.dashboard.cycling')
                  : t('pages.devices.crossingLights.dashboard.inactive')}
              </Typography>
            </Box>
          </Box>
        </Grid>

        {commandInProgress && (
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {t('pages.devices.commandProcessing')}
              </Typography>
              <CircularProgress size={18} />
            </Box>
          </Grid>
        )}

        {/* <Grid size={{ xs: 12, sm: 12, md: 6 }}>
          <Box
            sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', md: 'flex-end' }, alignItems: 'center' }}
          >
            <Button variant="contained" color="error" size="small" onClick={() => undefined}>
              {t('pages.devices.crossingLights.dashboard.activateLights')}
            </Button>
            <Button variant="outlined" color="error" size="small" onClick={() => undefined}>
              {t('pages.devices.crossingLights.dashboard.deactivateLightsShort')}
            </Button>
          </Box>
        </Grid> */}
      </Grid>
    </Paper>
  );
};
