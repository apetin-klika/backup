import { Paper, Grid, Box, Typography, CircularProgress, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { LightsConfig } from '../../types/device';
import { EditLightsSettingsButton } from './AdvancedControls/EditSettingsButton';
import { useRoleUtils } from '../../hooks/useRole';

interface LightsControlPanelProps {
  config: LightsConfig | null;
  areLightsOn: boolean;
  lightStatusOn: boolean;
  onEditSettings: () => void;
  onToggleLights: () => void;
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
  areLightsOn,
  lightStatusOn,
  onEditSettings,
  onToggleLights,
  commandInProgress,
}) => {
  const { t } = useTranslation();
  const { hasAnyRole } = useRoleUtils();
  const canToggleLights = hasAnyRole(['TENANT_ADMIN', 'CUSTOMER_MANAGER']);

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
                  bgcolor: lightStatusOn ? 'warning.main' : 'grey.300',
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {lightStatusOn
                  ? t('pages.devices.crossingLights.lightsOn')
                  : t('pages.devices.crossingLights.lightsOff')}
              </Typography>
            </Box>
          </Box>
        </Grid>

        {canToggleLights && (
          <Grid
            size={{ xs: 12, sm: 6, md: 'grow' }}
            order={{ xs: 3, sm: 4, md: 3 }}
            sx={{ display: { xs: commandInProgress ? 'block' : 'none', md: 'block' } }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                alignItems: { xs: 'flex-start', md: 'flex-end' },
              }}
            >
              {commandInProgress && (
                <>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, lineHeight: 1.4 }}>
                    &nbsp;
                  </Typography>
                  <Box sx={statusRowStyles}>
                    <CircularProgress size={16} />
                    <Typography variant="caption" color="text.secondary">
                      {t('pages.devices.commandProcessing')}
                    </Typography>
                  </Box>
                </>
              )}
            </Box>
          </Grid>
        )}

        {canToggleLights && (
          <Grid size={{ xs: 12, sm: 6, md: 'auto' }} order={{ xs: 4, sm: 3, md: 4 }}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                alignItems: { xs: 'flex-start', sm: 'flex-start', md: 'flex-end' },
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, lineHeight: 1.4 }}>
                &nbsp;
              </Typography>
              <Box sx={statusRowStyles}>
                <Button
                  variant={areLightsOn ? 'outlined' : 'contained'}
                  color="error"
                  size="small"
                  onClick={onToggleLights}
                  disabled={commandInProgress}
                >
                  {areLightsOn
                    ? t('pages.devices.crossingLights.dashboard.turnLightsOff')
                    : t('pages.devices.crossingLights.dashboard.toggleLights')}
                </Button>
              </Box>
            </Box>
          </Grid>
        )}
      </Grid>
    </Paper>
  );
};
