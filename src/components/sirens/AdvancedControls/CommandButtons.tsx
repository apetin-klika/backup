import { useTranslation } from 'react-i18next';
import { Button, Grid, Tooltip, Paper, Typography, Checkbox, FormControlLabel, FormGroup, Box } from '@mui/material';
import { useState } from 'react';
import { SearchableSelect } from '../../common';
import type { SirenCommandParam } from '../../../store/api/devicesApi';
import { AMPLIFIER_ZONE_BITS } from '../constants';

interface SirenCommandButtonsProps {
  onCommandButtonClick: (commandType: SirenCommandParam) => void;
  commandInProgress?: boolean;
}

export const SirenCommandButtons: React.FC<SirenCommandButtonsProps> = ({
  onCommandButtonClick,
  commandInProgress,
}) => {
  const { t } = useTranslation();
  const [commandType, setCommandType] = useState<{ id: SirenCommandParam; label: string } | null>(null);
  const [commandCode, setCommandCode] = useState<{ id: SirenCommandParam; label: string } | null>(null);
  const [amplifierZones, setAmplifierZones] = useState<boolean[]>(Array(AMPLIFIER_ZONE_BITS).fill(false));

  const controlActionsRight: Array<{ label: string; tooltip: string; type: SirenCommandParam }> = [
    {
      label: t('pages.devices.siren.dashboard.armSiren'),
      tooltip: t('pages.devices.siren.dashboard.armSirenTooltip'),
      type: '*_ARM__',
    },
    {
      label: t('pages.devices.siren.dashboard.disarmSiren'),
      tooltip: t('pages.devices.siren.dashboard.disarmSirenTooltip'),
      type: '*DISARM',
    },
    {
      label: t('pages.devices.siren.dashboard.cancelSiren'),
      tooltip: t('pages.devices.siren.dashboard.cancelSirenTooltip'),
      type: '*CANCEL',
    },
    {
      label: t('pages.devices.siren.dashboard.reportSiren'),
      tooltip: t('pages.devices.siren.dashboard.reportSirenTooltip'),
      type: '*REPORT',
    },
    {
      label: t('pages.devices.siren.dashboard.resetSiren'),
      tooltip: t('pages.devices.siren.dashboard.resetSirenTooltip'),
      type: '*RESET_',
    },
  ] as const;

  const commands: Array<{ label: string; id: SirenCommandParam }> = [
    {
      label: t('pages.devices.siren.dashboard.wailTone'),
      id: '*_WAIL_',
    },
    {
      label: t('pages.devices.siren.dashboard.pulsedWail'),
      id: '*P_WAIL',
    },
    {
      label: t('pages.devices.siren.dashboard.alternateWail'),
      id: '*A_WAIL',
    },
    {
      label: t('pages.devices.siren.dashboard.steadyWail'),
      id: '*STEADY',
    },
    {
      label: t('pages.devices.siren.dashboard.pulsedSteady'),
      id: '*P_STDY',
    },
    {
      label: t('pages.devices.siren.dashboard.alternateSteady'),
      id: '*A_STDY',
    },
    {
      label: t('pages.devices.siren.dashboard.auxTone'),
      id: '*_AUX__',
    },
    {
      label: t('pages.devices.siren.dashboard.publicAddress'),
      id: '*_VOICE',
    },
    {
      label: t('pages.devices.siren.dashboard.quietTest'),
      id: '*Q_TEST',
    },
    ...['A', 'B', 'C', 'D'].map((zone) => ({
      label: t('pages.devices.siren.dashboard.rotateZone', { zone }),
      id: `*ZONE${zone}_` as SirenCommandParam,
    })),
    ...Array.from({ length: 16 }, (_, i) => ({
      label: t('pages.devices.siren.dashboard.digitalVoiceMessage', {
        number: i + 1,
        message: String.fromCharCode(65 + i),
      }),
      id: `*MSG_${String.fromCharCode(65 + i)}_` as SirenCommandParam,
    })),
    {
      label: t('pages.devices.siren.dashboard.lowPowerMode'),
      id: '*LOWPWR',
    },
  ];

  const codeCommands: Array<{ label: string; id: SirenCommandParam }> = Array.from({ length: 50 }, (_, i) => ({
    label: t('pages.devices.siren.dashboard.codeCommand', { code: i + 1 }),
    id: `*CODE${String(i + 1).padStart(2, '0')}` as SirenCommandParam,
  }));

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1">{t('pages.devices.siren.dashboard.controls')}</Typography>
      <Grid container spacing={1} sx={{ mt: 1 }}>
        <Grid size={{ xs: 12, sm: 12 }}>
          <Box mb={3} display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={1} alignItems="baseline">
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
          </Box>
        </Grid>
        <Grid size={{ xs: 12, sm: 12 }}>
          <SearchableSelect
            value={commandType}
            label={t('pages.devices.siren.dashboard.selectCommand')}
            options={commands}
            onChange={(value) => {
              setCommandType(value);
            }}
            disabled={commandInProgress}
            fullWidth
            variant="compact"
            sx={{ mb: 1 }}
          />
          <Button
            variant="contained"
            disabled={commandInProgress}
            fullWidth
            onClick={() => {
              if (commandType) {
                onCommandButtonClick(commandType.id);
              }
            }}
          >
            {t('pages.devices.siren.dashboard.sendCommand')}
          </Button>
        </Grid>
        <Grid size={{ xs: 12, sm: 12 }}>
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
            {t('pages.devices.siren.dashboard.predefinedCode')}
          </Typography>
          <SearchableSelect
            value={commandCode}
            label={t('pages.devices.siren.dashboard.selectCode')}
            options={codeCommands}
            onChange={(value) => {
              setCommandCode(value);
            }}
            disabled={commandInProgress}
            fullWidth
            variant="compact"
            sx={{ mb: 1 }}
          />
          <Button
            variant="contained"
            disabled={commandInProgress}
            fullWidth
            onClick={() => {
              if (commandCode) {
                onCommandButtonClick(commandCode.id);
              }
            }}
          >
            {t('pages.devices.siren.dashboard.sendCode')}
          </Button>
        </Grid>
        <Grid size={{ xs: 12, sm: 12 }}>
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
            {t('pages.devices.siren.dashboard.amplifierZones')} (1 - {AMPLIFIER_ZONE_BITS})
          </Typography>
          <FormGroup row>
            {amplifierZones.map((isChecked, i) => (
              <FormControlLabel
                key={i}
                control={
                  <Checkbox
                    checked={isChecked}
                    onChange={() => {
                      setAmplifierZones((prevZones) => {
                        const newZones = [...prevZones];
                        newZones[i] = !newZones[i];
                        return newZones;
                      });
                    }}
                    disabled={commandInProgress}
                    size="small"
                  />
                }
                label={`Amp ${i + 1}`}
              />
            ))}
          </FormGroup>
          <Button
            variant="contained"
            disabled={commandInProgress}
            fullWidth
            onClick={() =>
              onCommandButtonClick(
                amplifierZones
                  .map((isChecked) => (isChecked ? '1' : '0'))
                  .join('')
                  .padStart(AMPLIFIER_ZONE_BITS + 1, '*') as SirenCommandParam,
              )
            }
          >
            {t('pages.devices.siren.dashboard.sendAmplifierCommand')}
          </Button>
        </Grid>
      </Grid>
    </Paper>
  );
};
