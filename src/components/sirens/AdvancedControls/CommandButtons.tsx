import { useTranslation } from 'react-i18next';
import { type SirenCommandType } from '../constants';
import { Stack, Button, Grid, Tooltip, Paper, Typography } from '@mui/material';

interface SirenCommandButtonsProps {
  onCommandButtonClick: (commandType: SirenCommandType) => void;
  commandInProgress?: boolean;
}

export const SirenCommandButtons: React.FC<SirenCommandButtonsProps> = ({
  onCommandButtonClick,
  commandInProgress,
}) => {
  const { t } = useTranslation();

  const controlActionsRight = [
    {
      label: t('pages.devices.siren.dashboard.armSiren'),
      tooltip: t('pages.devices.siren.dashboard.armSirenTooltip'),
      type: 'ARM',
    },
    {
      label: t('pages.devices.siren.dashboard.disarmSiren'),
      tooltip: t('pages.devices.siren.dashboard.disarmSirenTooltip'),
      type: 'DISARM',
    },
    {
      label: t('pages.devices.siren.dashboard.cancelSiren'),
      tooltip: t('pages.devices.siren.dashboard.cancelSirenTooltip'),
      type: 'CANCEL',
    },
    {
      label: t('pages.devices.siren.dashboard.reportSiren'),
      tooltip: t('pages.devices.siren.dashboard.reportSirenTooltip'),
      type: 'REPORT',
    },
    {
      label: t('pages.devices.siren.dashboard.resetSiren'),
      tooltip: t('pages.devices.siren.dashboard.resetSirenTooltip'),
      type: 'RESET',
    },
  ] as const;

  const controlActionsLeft = [
    {
      label: t('pages.devices.siren.dashboard.activateWail'),
      tooltip: t('pages.devices.siren.dashboard.activateWailTooltip'),
      type: 'WAIL',
    },
    {
      label: t('pages.devices.siren.dashboard.publicAddress'),
      tooltip: t('pages.devices.siren.dashboard.publicAddressTooltip'),
      type: 'PUBLIC_ADDRESS',
    },
    {
      label: t('pages.devices.siren.dashboard.quietTest'),
      tooltip: t('pages.devices.siren.dashboard.quietTestTooltip'),
      type: 'QUIET_TEST',
    },
  ] as const;

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1">{t('pages.devices.siren.dashboard.controls')}</Typography>
      <Grid container spacing={1} sx={{ mt: 1 }}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Stack spacing={1}>
            {controlActionsLeft.map((action) => (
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
        <Grid size={{ xs: 12, sm: 6 }}>
          <Stack spacing={1}>
            {controlActionsRight.map((action) => (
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
