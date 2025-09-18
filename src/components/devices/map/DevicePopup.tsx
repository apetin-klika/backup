import { Typography, Box } from '@mui/material';
import { type DeviceSnapshot } from './utils';
import { useTranslation } from 'react-i18next';
import { celsiusToFahrenheit, getUnitTime, useSensorDataLabels } from '../../dashboards/utils';

interface DevicePopupProps {
  telemetryItem: DeviceSnapshot;
}

export const DevicePopup: React.FC<DevicePopupProps> = ({ telemetryItem }) => {
  const { t } = useTranslation();
  const { getImage, formatFloatMetric, getFfi1, getDrInd, getDepthInd, getDepth1, getSignalStrength, getGatewayType } =
    useSensorDataLabels();

  const image = getImage(telemetryItem.pict, telemetryItem.IMEI);

  const ffi1 = getFfi1(telemetryItem);
  const drInd = getDrInd(telemetryItem);
  const depthInd = getDepthInd(telemetryItem);
  const depth1 = getDepth1(telemetryItem);
  const gatewayTypeStr = getGatewayType(telemetryItem.gatewayType ? parseInt(telemetryItem.gatewayType.toString()) : 0);

  return (
    <Box sx={{ maxWidth: 350 }}>
      <Typography variant="body2">
        <b>{t('pages.dashboards.sensorData.unit')}:</b> {telemetryItem.name}
        <br />
        <b>{t('pages.dashboards.sensorData.dataTimestamp')}:</b> {getUnitTime(telemetryItem.dataTimestamp)}
        <br />
        <b>{t('pages.dashboards.sensorData.imageTimestamp')}:</b> {image.time}
      </Typography>
      <img
        id="awareImage"
        style={{ width: '100%', height: 240, display: 'block', margin: '0 auto' }}
        alt={telemetryItem.name}
        src={image.url}
      />
      <Box sx={{ mt: 1 }}>
        <Typography variant="body2">
          <b>{t('pages.dashboards.sensorData.riseRateIndicator')}:</b> {ffi1}
          <br />
          <b>{t('pages.dashboards.sensorData.dropRateIndicator')}:</b> {drInd}
          <br />
          <b>{t('pages.dashboards.sensorData.depthAlertIndicator')}:</b> {depthInd}
          <br />
          <b>{t('pages.dashboards.sensorData.depthAlertLevels')}:</b> (1){' '}
          {formatFloatMetric(telemetryItem.depthDet1, 1)} in. (2) {formatFloatMetric(telemetryItem.depthDet2, 1)} in.
          (3) {formatFloatMetric(telemetryItem.depthDet3, 1)} in.
          <br />
          <b>{t('pages.dashboards.sensorData.depthIndicator')}:</b> {depth1}
          <br />
          <b>{t('pages.dashboards.sensorData.waterTemp')}:</b>{' '}
          {telemetryItem.h2oTemp && celsiusToFahrenheit(parseFloat(telemetryItem.h2oTemp))}
          <br />
          <b>{t('pages.dashboards.sensorData.battery')}:</b> {formatFloatMetric(telemetryItem.battery, 1)}
          &nbsp;&nbsp;<b>{t('pages.dashboards.sensorData.signalStrength')}:</b> {getSignalStrength(telemetryItem.rssi)}
          <br />
          <b>{t('pages.dashboards.sensorData.latitude')}:</b> {formatFloatMetric(telemetryItem.lat, 4)}
          &nbsp;&nbsp;<b>{t('pages.dashboards.sensorData.longitude')}:</b> {formatFloatMetric(telemetryItem.lon, 4)}
          <br />
          <b>{t('pages.dashboards.sensorData.elevation')}:</b> {formatFloatMetric(telemetryItem.elev, 0)} ft
          <br />
          <b>{t('pages.dashboards.sensorData.gatewayType')}:</b> {gatewayTypeStr}
        </Typography>
      </Box>
    </Box>
  );
};
