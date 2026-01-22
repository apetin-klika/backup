import { useTranslation } from 'react-i18next';
import { type LightsCommandType } from '../constants';
import { Button, Tooltip, Paper, Typography, Box } from '@mui/material';

interface LightsCommandButtonsProps {
  onCommandButtonClick: (commandType: LightsCommandType, relayNumber?: number) => void;
  commandInProgress?: boolean;
}

export const LightsCommandButtons: React.FC<LightsCommandButtonsProps> = ({
  onCommandButtonClick,
  commandInProgress,
}) => {
  const { t } = useTranslation();

  const controlActions = [
    {
      label: t('pages.devices.crossingLights.dashboard.getRelays'),
      tooltip: t('pages.devices.crossingLights.dashboard.getRelaysTooltip'),
      type: 'GET_RELAYS',
    },
    {
      label: t('pages.devices.crossingLights.dashboard.toggleLights'),
      tooltip: t('pages.devices.crossingLights.dashboard.toggleLightsTooltip'),
      type: 'TOGGLE_RELAYS',
    },
    {
      label: t('pages.devices.crossingLights.dashboard.turnLightsOff'),
      tooltip: t('pages.devices.crossingLights.dashboard.turnLightsOffTooltip'),
      type: 'DETOGGLE_RELAYS',
    },
  ] as const;

  const engineeringActions = [
    ...Array.from({ length: 8 }, (_, i) => i + 1).map((relayNumber) => {
      if (relayNumber !== 2) {
        return {
          label: t('pages.devices.crossingLights.dashboard.activateLight', { relayNumber }),
          tooltip: t('pages.devices.crossingLights.dashboard.activateLightTooltip', { relayNumber }),
          type: 'ACTIVATE' as LightsCommandType,
          relayNumber,
        };
      }

      return {
        label: t('pages.devices.crossingLights.dashboard.cycleLights', { relayNumber }),
        tooltip: t('pages.devices.crossingLights.dashboard.cycleLightsTooltip', { relayNumber }),
        type: 'ACTIVATE' as LightsCommandType,
        relayNumber,
      };
    }),
    ...Array.from({ length: 8 }, (_, i) => i + 1).map((relayNumber) => {
      if (relayNumber !== 2) {
        return {
          label: t('pages.devices.crossingLights.dashboard.deactivateLights', { relayNumber }),
          tooltip: t('pages.devices.crossingLights.dashboard.deactivateLightsTooltip', { relayNumber }),
          type: 'DEACTIVATE' as LightsCommandType,
          relayNumber,
        };
      }

      return {
        label: t('pages.devices.crossingLights.dashboard.deactivateCycling', { relayNumber }),
        tooltip: t('pages.devices.crossingLights.dashboard.deactivateCyclingTooltip', { relayNumber }),
        type: 'DEACTIVATE' as LightsCommandType,
        relayNumber,
      };
    }),
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.lightCommands')}</Typography>
      <Box mb={3} display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={1} alignItems="baseline">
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
      </Box>
      <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.engineeringControls')}</Typography>
      <Box mb={3} display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={1} alignItems="stretch">
        {engineeringActions.map((action) => (
          <Tooltip key={action.label} title={action.tooltip} placement="right">
            <Button
              variant="contained"
              disabled={commandInProgress}
              fullWidth
              onClick={() => onCommandButtonClick(action.type, action.relayNumber)}
            >
              {action.label}
            </Button>
          </Tooltip>
        ))}
      </Box>
    </Paper>
  );
};
