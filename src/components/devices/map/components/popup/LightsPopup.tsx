import { Box, Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { getUnitTime } from '../../../../dashboards/utils';
import type { DevicePopupProps } from './DevicePopup';

type LightsPopupProps = DevicePopupProps;

export const LightsPopup: React.FC<LightsPopupProps> = ({ telemetryItem, children }) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ minWidth: { xs: '240px', sm: '350px' }, fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>
      <Grid container spacing={0}>
        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.crossingLights.dashboard.lastCommandDate')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{getUnitTime(telemetryItem.lightsTimestamp)}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.crossingLights.dashboard.connectionState')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem.lightConnection}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.crossingLights.dashboard.status')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem?.lightStatus}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.crossingLights.dashboard.cyclingStatus')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem?.relay2Status}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.crossingLights.dashboard.lastCommand')}:</b>
        </Grid>
        <Grid sx={{ mb: 1 }} size={{ xs: 6 }}>{telemetryItem?.lastLightCommand}</Grid>
        <Grid sx={{ mb: 1 }} size={{ xs: 12 }}>{children}</Grid>
      </Grid>
    </Box>
  );
};
