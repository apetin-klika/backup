import { Box, Grid, Link } from '@mui/material';
import { type DeviceSnapshot } from './utils';
import { useTranslation } from 'react-i18next';
import { getUnitTime } from '../../dashboards/utils';
import { type NavigateFunction } from 'react-router-dom';

interface SirenPopupProps {
  telemetryItem: DeviceSnapshot;
  dashboardId?: string;
  navigate?: NavigateFunction;
}

export const SirenPopup: React.FC<SirenPopupProps> = ({ telemetryItem, dashboardId, navigate }) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ minWidth: { xs: '240px', sm: '350px' }, fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>
      <Grid container spacing={0}>
        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.unitNumber')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{telemetryItem.sirenUnitNumber}</Grid>
        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.lastCommandDate')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{getUnitTime(telemetryItem.sirenTimestamp)}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.functionState')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{telemetryItem.sirenFunctionState}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.connectionState')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem.sirenConnection}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.unitType')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem?.sirenUnitType}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.statusBits')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem?.sirenStatus}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.lastCommand')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{telemetryItem?.sirenCommand}</Grid>
        <Grid size={{ xs: 12 }}>
          {navigate && (
            <Link
              onClick={() => navigate(`/dashboards/${dashboardId}/devices/${telemetryItem.id}/siren`)}
              sx={{ cursor: 'pointer', mr: 2 }}
            >
              {t('pages.devices.siren.goToSirenDashboard')}
            </Link>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};
