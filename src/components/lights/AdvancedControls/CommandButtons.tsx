import { useTranslation } from 'react-i18next';
import { type LightsCommandType } from '../constants';
import { Stack, Button, Grid, Tooltip, Paper, Typography } from '@mui/material';

interface LightsCommandButtonsProps {
  onCommandButtonClick: (commandType: LightsCommandType) => void;
  commandInProgress?: boolean;
}

export const LightsCommandButtons: React.FC<LightsCommandButtonsProps> = ({
  onCommandButtonClick,
  commandInProgress,
}) => {
  const { t } = useTranslation();

  const controlActions = [
    {
      label: t('pages.devices.crossingLights.dashboard.activateLight'),
      tooltip: t('pages.devices.crossingLights.dashboard.activateLightTooltip'),
      type: 'ACTIVATE',
    },
    {
      label: t('pages.devices.crossingLights.dashboard.cycleLights'),
      tooltip: t('pages.devices.crossingLights.dashboard.cycleLightsTooltip'),
      type: 'CYCLE',
    },
    {
      label: t('pages.devices.crossingLights.dashboard.deactivateLights'),
      tooltip: t('pages.devices.crossingLights.dashboard.deactivateLightsTooltip'),
      type: 'DEACTIVATE',
    },
    {
      label: t('pages.devices.crossingLights.dashboard.deactivateCycling'),
      tooltip: t('pages.devices.crossingLights.dashboard.deactivateCyclingTooltip'),
      type: 'DEACTIVATE_CYCLING',
    },
    {
      label: t('pages.devices.crossingLights.dashboard.getRelays'),
      tooltip: t('pages.devices.crossingLights.dashboard.getRelaysTooltip'),
      type: 'GET_RELAYS',
    },
  ] as const;

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.lightCommands')}</Typography>
      <Grid container spacing={1} sx={{ mt: 1 }}>
        <Grid size={{ xs: 12 }}>
          <Stack spacing={1}>
            {controlActions.map((action) => (
              <Tooltip key={action.label} title={action.tooltip} placement="right">
                <Button
                  variant="contained"
                  disabled={commandInProgress}
                  fullWidth
                  onClick={() => onCommandButtonClick(action.type)}
                >
                  {action.label}
                </Button>
              </Tooltip>
            ))}
          </Stack>
        </Grid>
      </Grid>
    </Paper>
  );
};
