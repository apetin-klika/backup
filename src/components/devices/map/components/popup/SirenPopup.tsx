import { Box, Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { getUnitTime } from '../../../../dashboards/utils';
import type { DevicePopupProps } from './DevicePopup';

type SirenPopupProps = DevicePopupProps;

export const SirenPopup: React.FC<SirenPopupProps> = ({ telemetryItem, children }) => {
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
          <b>{t('pages.devices.siren.dashboard.sirenStatus')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <b>{telemetryItem?.sirenStatus}</b>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.devices.siren.dashboard.lastCommand')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{telemetryItem?.sirenCommand}</Grid>
        <Grid sx={{ mb: 1 }} size={{ xs: 12 }}>{children}</Grid>
      </Grid>
    </Box>
  );
};
