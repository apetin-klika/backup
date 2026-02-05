import { Paper, Grid, Box, Typography, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { DeviceSnapshot } from '../devices/map/utils';
import type { SirenConfig } from '../../types/device';
import { EditSirenSettingsButton } from './AdvancedControls/EditSettingsButton';
import { isSirenFunctionStateRed } from '../../services/sirenService';

interface SirenControlPanelProps {
  config?: SirenConfig | null;
  sirenTelemetry?: DeviceSnapshot;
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

export const SirenControlPanel: React.FC<SirenControlPanelProps> = ({
  config,
  sirenTelemetry,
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
              {t('pages.devices.siren.dashboard.autoTriggerMode')}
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
              <EditSirenSettingsButton onClick={onEditSettings} />
            </Box>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, lineHeight: 1.4 }}>
              {t('pages.devices.siren.dashboard.sirenMode')}
            </Typography>
            <Box sx={statusRowStyles}>
              <Box
                sx={{
                  ...statusIndicatorStyles,
                  bgcolor: isSirenFunctionStateRed(sirenTelemetry?.sirenFunctionState) ? 'warning.main' : 'grey.300',
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {sirenTelemetry?.sirenFunctionState}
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
            sx={{
              display: 'flex',
              gap: 1,
              justifyContent: { xs: 'flex-start', md: 'flex-end' },
              alignItems: 'center',
            }}
          >
            <Button variant="contained" color="error" size="small" onClick={() => undefined}>
              {t('pages.devices.siren.dashboard.activateSiren')}
            </Button>
            <Button variant="outlined" color="error" size="small" onClick={() => undefined}>
              {t('pages.devices.siren.dashboard.deactivateSiren')}
            </Button>
          </Box>
        </Grid> */}
      </Grid>
    </Paper>
  );
};
