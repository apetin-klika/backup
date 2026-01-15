import { Box, Grid, Link } from '@mui/material';
import { type DeviceSnapshot } from './utils';
import { useTranslation } from 'react-i18next';
import { getUnitTime } from '../../dashboards/utils';
import { type NavigateFunction } from 'react-router-dom';

interface LightsPopupProps {
  telemetryItem: DeviceSnapshot;
  dashboardId?: string;
  navigate?: NavigateFunction;
}

export const LightsPopup: React.FC<LightsPopupProps> = ({ telemetryItem, dashboardId, navigate }) => {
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
        <Grid size={{ xs: 6 }}>{telemetryItem?.lastLightCommand}</Grid>
        <Grid size={{ xs: 12 }}>
          {navigate && (
            <Link
              onClick={() => navigate(`/dashboards/${dashboardId}/devices/${telemetryItem.id}/crossing-lights`)}
              sx={{ cursor: 'pointer', mr: 2 }}
            >
              {t('pages.devices.crossingLights.goToLightsDashboard')}
            </Link>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};
