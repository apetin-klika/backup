import { Box, Grid, Link } from '@mui/material';
import { type DeviceSnapshot } from './utils';
import { useTranslation } from 'react-i18next';
import { celsiusToFahrenheitString, getUnitTime, useSensorDataLabels } from '../../dashboards/utils';
import { type NavigateFunction } from 'react-router-dom';

interface SensorPopupProps {
  telemetryItem: DeviceSnapshot;
  dashboardId?: string;
  navigate?: NavigateFunction;
  isSelected?: boolean;
  isComparison?: boolean;
  canAddToComparison?: boolean;
  onComparisonToggle?: () => void;
}

export const SensorPopup: React.FC<SensorPopupProps> = ({
  telemetryItem,
  dashboardId,
  navigate,
  isSelected,
  isComparison,
  canAddToComparison,
  onComparisonToggle,
}) => {
  const { t } = useTranslation();
  const { getImage, formatFloatMetric, getFfi1, getDrInd, getDepthInd, getDepth1, getSignalStrength, getGatewayType } =
    useSensorDataLabels();

  const image = getImage(telemetryItem.pict, telemetryItem.IMEI);

  const ffi1 = getFfi1(telemetryItem);
  const drInd = getDrInd(telemetryItem);
  const depthInd = getDepthInd(telemetryItem);
  const depth1 = getDepth1(telemetryItem);
  const gatewayTypeStr = getGatewayType(telemetryItem.gatewayType);
  const { label: signalStrengthLabel } = getSignalStrength(telemetryItem.rssi);

  return (
    <Box sx={{ minWidth: { xs: '240px', sm: '350px' }, fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>
      <Grid container spacing={0}>
        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.unit')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{telemetryItem.label || telemetryItem.name}</Grid>
        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.dataTimestamp')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{getUnitTime(telemetryItem.dataTimestamp)}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.imageTimestamp')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{image.time}</Grid>

        <Grid
          size={{ xs: 12 }}
          sx={{
            display: { xs: 'none', sm: 'initial' },
            justifyContent: 'center',
            margin: '10px 0',
          }}
        >
          <img
            id="awareImage"
            style={{ width: '300px', height: '169px', display: 'block', margin: '0 auto' }}
            alt={telemetryItem.label || telemetryItem.name}
            src={image.url}
          />
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.riseRateIndicator')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <span style={{ color: telemetryItem.ffi1 === '1' ? 'red' : 'inherit' }}>{ffi1}</span>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.dropRateIndicator')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <span style={{ color: telemetryItem.drInd === '1' ? 'red' : 'inherit' }}>{drInd}</span>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.depthAlertIndicator')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <span style={{ color: telemetryItem.depthInd === '1' ? 'red' : 'inherit' }}>{depthInd}</span>
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.depthAlertLevels')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          (1) {formatFloatMetric(telemetryItem.depthDet1, 1)} in. (2) {formatFloatMetric(telemetryItem.depthDet2, 1)}{' '}
          in. (3) {formatFloatMetric(telemetryItem.depthDet3, 1)} in.
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.depthIndicator')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{depth1}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.waterTemp')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>
          {telemetryItem.h2oTemp && celsiusToFahrenheitString(parseFloat(telemetryItem.h2oTemp))}
        </Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.battery')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{formatFloatMetric(telemetryItem.battery, 1)}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.signalStrength')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{signalStrengthLabel}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.latitude')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{formatFloatMetric(telemetryItem.lat, 4)}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.longitude')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{formatFloatMetric(telemetryItem.lon, 4)}</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.elevation')}:</b>
        </Grid>
        <Grid size={{ xs: 6 }}>{formatFloatMetric(telemetryItem.elev, 0)} ft</Grid>

        <Grid size={{ xs: 6 }}>
          <b>{t('pages.dashboards.sensorData.gatewayType')}:</b>
        </Grid>
        <Grid sx={{ mb: 1 }} size={{ xs: 6 }}>
          {gatewayTypeStr}
        </Grid>
        <Grid size={{ xs: 12 }}>
          {navigate && (
            <Link
              onClick={() => navigate(`/dashboards/${dashboardId}/devices/${telemetryItem.id}`)}
              sx={{ cursor: 'pointer', mr: 2 }}
            >
              {t('pages.dashboards.goToDeviceDashboard')}
            </Link>
          )}
          {!isSelected && onComparisonToggle && (isComparison || canAddToComparison) && (
            <Link
              onClick={onComparisonToggle}
              sx={{
                cursor: 'pointer',
                color: isComparison ? 'secondary.main' : 'primary.main',
              }}
            >
              {isComparison ? t('pages.dashboards.removeFromComparison') : t('pages.dashboards.addToComparison')}
            </Link>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};
