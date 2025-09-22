import React from 'react';
import { Card, CardContent, Typography, Grid, Box, Divider } from '@mui/material';
import { type DeviceSnapshot } from '../devices/map/utils';
import { celsiusToFahrenheit, feetToMeters, mbarToInhg, getUnitTime, useSensorDataLabels } from './utils';
import { useTranslation } from 'react-i18next';

interface SensorDataProps {
  snapshot: DeviceSnapshot;
}

export const SensorData: React.FC<SensorDataProps> = ({ snapshot }) => {
  const { t } = useTranslation();
  const {
    getDepth1,
    getImage,
    getSdiData,
    getDeviceType,
    getGatewayType,
    getFfi1,
    getDrInd,
    getDepthInd,
    formatFloatMetric,
  } = useSensorDataLabels();
  const { sdiData1, sdiData2 } = getSdiData(snapshot.model, snapshot);
  const deviceTypeStr = getDeviceType(snapshot.model);
  const gatewayTypeStr = getGatewayType(snapshot.gatewayType);

  const depth1 = getDepth1(snapshot);

  const ffi1 = getFfi1(snapshot);

  const drInd = getDrInd(snapshot);

  const depthInd = getDepthInd(snapshot);

  const image = getImage(snapshot.pict, snapshot.IMEI);

  const telemetryTime = getUnitTime(snapshot.dataTimestamp);

  return (
    <Grid container spacing={1}>
      <Grid size={{ xs: 12, lg: 6 }} spacing={1} sx={{ fontSize: { xs: '0.75rem', sm: 'initial' } }}>
        <Card>
          <CardContent>
            <Grid container spacing={1}>
              <Grid size={{ xs: 12 }}>
                <Typography variant="h6" gutterBottom>
                  {t('pages.dashboards.sensorData.sensorData')}
                </Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>
              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.riseRateIndicator')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="ffi1">
                <span style={{ color: snapshot.ffi1 === '1' ? 'red' : 'inherit' }}>{ffi1}</span>
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.dropRateIndicator')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="drInd">
                <span style={{ color: snapshot.drInd === '1' ? 'red' : 'inherit' }}>{drInd}</span>
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.depthTriggerIndicator')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="depthInd">
                <span style={{ color: snapshot.depthInd === '1' ? 'red' : 'inherit' }}>{depthInd}</span>
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.cellSignalStrength')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }}>-{snapshot.rssi} dB</Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.imei')} #:</b>
              </Grid>
              <Grid size={{ xs: 5 }}>{snapshot.IMEI}</Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.radioId')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="NI">
                {(snapshot.NI as string | undefined)?.padStart(5, '0')}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.battery')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }}>{formatFloatMetric(snapshot.battery, 1)} V</Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.gpsLocation')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }}>
                {formatFloatMetric(snapshot.lat, 4)}, {formatFloatMetric(snapshot.lon, 4)}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.elevation')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="elev">
                {snapshot.elev && feetToMeters(parseFloat(snapshot.elev))}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.barometricPressure')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="baro">
                {snapshot.baro && mbarToInhg(parseFloat(snapshot.baro))} hPa
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.depthMeasurement')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="depth1">
                {depth1}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.waterTemperature')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="h2oTemp">
                {snapshot.h2oTemp && celsiusToFahrenheit(parseFloat(snapshot.h2oTemp))}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.deviceType')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="deviceType">
                {deviceTypeStr}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.sdi12Data')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="sdiData1">
                {sdiData1}
              </Grid>
              <Grid size={{ xs: 7 }}></Grid>
              <Grid size={{ xs: 5 }} id="sdiData2">
                {sdiData2}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.timestamp')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="unitTimeData">
                {telemetryTime}
              </Grid>

              <Grid size={{ xs: 7 }}>
                <b>{t('pages.dashboards.sensorData.gatewayType')}:</b>
              </Grid>
              <Grid size={{ xs: 5 }} id="gatewayType">
                {gatewayTypeStr}
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>
      <Grid size={{ xs: 12, lg: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {image.time
                ? t('pages.dashboards.sensorData.imageFromDevice')
                : t('pages.dashboards.sensorData.noImageAvailable')}
            </Typography>
            {image.time && (
              <>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ mt: 2, mb: 1, mx: 'auto', height: { xs: '140px', sm: '240px' }, maxWidth: '320px' }}>
                  <img
                    id="awareImage"
                    style={{ width: '100%', height: '100%', display: 'block', margin: '0 auto' }}
                    alt="Sensor"
                    src={image.url}
                  />
                </Box>
                <Typography id="imageLabel" align="center" variant="caption" display="block">
                  {image.label}: {image.time}
                </Typography>
              </>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};
