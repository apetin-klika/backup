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

const statusIndicatorStyles = {
  width: 10,
  height: 10,
  borderRadius: '50%',
  flexShrink: 0,
};

const statusRowStyles = {
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  minHeight: 28,
};

export const LightsControlPanel: React.FC<LightsControlPanelProps> = ({
  config,
  lightsTelemetry,
  onEditSettings,
  commandInProgress,
}) => {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Grid container spacing={2} alignItems="stretch">
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, lineHeight: 1.4 }}>
              {t('pages.devices.crossingLights.dashboard.autoTriggerMode')}
            </Typography>
            <Box sx={statusRowStyles}>
              <Box
                sx={{
                  ...statusIndicatorStyles,
                  bgcolor: config?.enabled ? 'success.main' : 'grey.300',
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
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, lineHeight: 1.4 }}>
              {t('pages.devices.crossingLights.dashboard.lightMode')}
            </Typography>
            <Box sx={statusRowStyles}>
              <Box
                sx={{
                  ...statusIndicatorStyles,
                  bgcolor: lightsTelemetry?.lightStatus === "1" ? 'warning.main' : 'grey.300',
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {lightsTelemetry?.lightStatus === "1"
                  ? t('pages.devices.crossingLights.dashboard.cycling')
                  : t('pages.devices.crossingLights.dashboard.inactive')}
              </Typography>
            </Box>
          </Box>
        </Grid>

        {commandInProgress && (
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'flex-end' }}>
              <Box sx={statusRowStyles}>
                <CircularProgress size={16} />
                <Typography variant="caption" color="text.secondary">
                  {t('pages.devices.commandProcessing')}
                </Typography>
              </Box>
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
