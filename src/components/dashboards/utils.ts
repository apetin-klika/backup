import { useTranslation } from 'react-i18next';
import type { DeviceSnapshot } from '../devices/map/utils';
import { envVarsLoader } from '../../utils/env-var-loader';
import { parseFloatMetric } from '../../utils/parseFloatMetric';

export function celsiusToFahrenheit(celsius: number) {
  return celsius * (9 / 5) + 32;
}

export function celsiusToFahrenheitString(celsius: string) {
  const celsiusValue = parseFloatMetric(celsius);
  if (celsiusValue === null) {
    return celsius;
  }
  const tempF = celsiusToFahrenheit(celsiusValue);
  return celsiusValue + ' °C / ' + tempF.toFixed(1) + ' °F';
}

export function feetToMeters(feet: string) {
  const feetValue = parseFloatMetric(feet);
  if (feetValue === null) {
    return feet;
  }
  const meters = feetValue / 3.281;
  return feetValue + ' ft / ' + meters.toFixed(1) + ' m';
}

export function inchesToMm(inches: number) {
  const millimeters = inches * 25.4;
  return ' / ' + millimeters.toFixed(2) + ' mm';
}

export function inchesToFeet(inches: number | string) {
  if (typeof inches === 'string' && inches.includes('disabled')) {
    return inches;
  } else {
    const feet = Number(inches) / 12;
    return inches + ' in / ' + feet.toFixed(1) + ' ft';
  }
}

export function mbarToInhg(mbar: string) {
  const mbarValue = parseFloatMetric(mbar);
  if (mbarValue === null) {
    return mbar;
  }
  const inhg = mbarValue / 33.864;
  return mbarValue + ' mbar / ' + inhg.toFixed(2) + ' inHg';
}

const mbToInchesFresh = 2.475;
const mbToInchesSalt = 2.525;

export function pressureToLength(mbar: number, saltwater: string) {
  const inches = saltwater == '1' ? mbToInchesSalt * mbar : mbToInchesFresh * mbar;
  return inches.toFixed(2);
}

export function lengthToPressure(inches: number, saltwater: string) {
  const pressure = saltwater == '1' ? inches / mbToInchesSalt : inches / mbToInchesFresh;
  return pressure.toFixed(2);
}

export function secondsToMin(seconds: number) {
  const minutes = seconds * 60;
  return minutes.toFixed(1);
}

export function minToSeconds(minutes: number) {
  const seconds = minutes / 60;
  return seconds.toFixed(2);
}

function checkTime(i: number) {
  if (i < 10) {
    return '0' + i;
  }
  return i.toString();
}

export function startTime() {
  const now = new Date();

  const formatDateTime = (date: Date, timeZone?: string) => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      ...(timeZone && { timeZone }),
    };

    const formatter = new Intl.DateTimeFormat(undefined, options);
    const parts = formatter.formatToParts(date);

    const datePart = `${parts.find((p) => p.type === 'month')?.value}/${parts.find((p) => p.type === 'day')?.value}/${parts.find((p) => p.type === 'year')?.value}`;
    const timePart = `${parts.find((p) => p.type === 'hour')?.value}:${parts.find((p) => p.type === 'minute')?.value}:${parts.find((p) => p.type === 'second')?.value}`;

    return `${datePart} ${timePart}`;
  };

  const localTime = formatDateTime(now);
  const utcTime = formatDateTime(now, 'UTC');

  return {
    localTime,
    utcTime,
  };
}

export function getUnitTime(snapshotTime?: number | string | null) {
  //display time from unit
  if (snapshotTime) {
    const telemetryTime = new Date(snapshotTime).toLocaleString(undefined, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    return telemetryTime;
  }
}

export const useSensorDataLabels = () => {
  const { t } = useTranslation();

  const deviceTypeMap = {
    '0': t('pages.dashboards.sensorData.wlpSensorOnly'),
    '1': t('pages.dashboards.sensorData.wlpSensorSoil'),
    '2': t('pages.dashboards.sensorData.wlpWaterlog'),
    '3': t('pages.dashboards.sensorData.wlpIntellisense'),
    '4': t('pages.dashboards.sensorData.waterLevelRadar'),
  };

  const gatewayTypeMap = {
    '1': t('pages.dashboards.sensorData.gatewayCellular'),
    '2': t('pages.dashboards.sensorData.gatewayIridium'),
  };

  const getDeviceType = (deviceType?: string | null) => {
    if (!deviceType) return t('pages.dashboards.sensorData.unknownDevice');

    return deviceTypeMap[deviceType as keyof typeof deviceTypeMap] || t('pages.dashboards.sensorData.unknownDevice');
  };

  const getGatewayType = (gatewayType?: string | null) => {
    if (!gatewayType) return t('pages.dashboards.sensorData.unknownGatewayType');

    return (
      gatewayTypeMap[gatewayType as keyof typeof gatewayTypeMap] || t('pages.dashboards.sensorData.unknownGatewayType')
    );
  };

  const getSdiData = (deviceType: string | null, snapshot: DeviceSnapshot) => {
    if (deviceType === '2' || deviceType === '3') {
      return {
        sdiData1: snapshot.dropSDI
          ? t('pages.dashboards.sensorData.sdiDropCount', { value: snapshot.dropSDI })
          : t('common.notAvailable'),
      };
    } else if (deviceType === '1') {
      return {
        sdiData1: snapshot.soilSDI
          ? t('pages.dashboards.sensorData.soilSDI', { value: snapshot.soilSDI })
          : t('common.notAvailable'),
        sdiData2: snapshot.soilTempSDI
          ? t('pages.dashboards.sensorData.soilTempSDI', {
              value: celsiusToFahrenheitString(snapshot.soilTempSDI),
            })
          : t('common.notAvailable'),
      };
    }
    return { sdiData1: t('common.notAvailable'), sdiData2: t('common.notAvailable') };
  };

  const getDepth1 = (snapshot: DeviceSnapshot) => {
    const depth1 = parseFloatMetric(snapshot.depth1);
    if (depth1 === null) {
      return t('common.notAvailable');
    }

    const depthMm = inchesToMm(depth1);
    return inchesToFeet(depth1) + depthMm;
  };

  const getFfi1 = (snapshot: DeviceSnapshot) => {
    if (snapshot?.ffi1 === '0') {
      return t('pages.dashboards.sensorData.noFlooding');
    } else if (snapshot.ffi1 === '1') {
      return t('pages.dashboards.sensorData.flooding');
    }

    return t('pages.dashboards.sensorData.unknownState');
  };

  const getDrInd = (snapshot: DeviceSnapshot) => {
    if (snapshot.drInd === '0') {
      return t('pages.dashboards.sensorData.noDropRateAlert');
    } else if (snapshot.drInd === '1') {
      return t('pages.dashboards.sensorData.dropRateAlert');
    }

    return t('pages.dashboards.sensorData.unknownState');
  };

  const getDepthInd = (snapshot: DeviceSnapshot) => {
    if (snapshot.depthInd === '0') {
      return t('pages.dashboards.sensorData.noDepthAlert');
    } else if (snapshot.depthInd === '1') {
      return t('pages.dashboards.sensorData.depthAlert');
    }

    return t('pages.dashboards.sensorData.unknownState');
  };

  const getSignalStrength = (value: string | null) => {
    const rssi = parseFloatMetric(value);
    if (rssi === null) return { label: t('common.notAvailable'), bars: 0 };

    let label = '';
    let bars = 0;

    if (rssi <= 50 && rssi > 0) {
      label = t('pages.dashboards.sensorData.highSignalStrength');
      bars = 5;
    } else if (rssi <= 75.2 && rssi >= 50) {
      label = t('pages.dashboards.sensorData.highSignalStrength');
      bars = 4;
    } else if (rssi <= 87.8 && rssi >= 75.3) {
      label = t('pages.dashboards.sensorData.mediumSignalStrength');
      bars = 3;
    } else if (rssi <= 100.4 && rssi >= 87.9) {
      label = t('pages.dashboards.sensorData.mediumSignalStrength');
      bars = 2;
    } else if (rssi >= 100.5) {
      label = t('pages.dashboards.sensorData.lowSignalStrength');
      bars = 1;
    } else {
      label = t('common.notAvailable');
    }

    return { label, bars };
  };

  const getImage = (pict?: string | null, IMEI?: string | null) => {
    const imageUrl = envVarsLoader().imageUrl;
    let address = 'null';
    if (typeof pict !== 'undefined' && pict !== 'null' && pict != null && pict !== '') {
      if (pict == 'null') {
        address = 'null';
      } else {
        address = '/' + IMEI + '/' + pict;
      }

      //parse filename into GMT string time
      const pict2 = pict.split('_');
      const pictDate = pict2[2]; //2021-05-25
      let pictTime = pict2[3]; //170722.jpg
      const pictTimeArray = pictTime.split('.');
      pictTime = pictTimeArray[0]; //170722

      const pictHour = pictTime.substring(0, 2); //17
      const pictMin = pictTime.substring(2, 4); //07
      const pictSec = pictTime.substring(4, 6); //22

      let pictDateString = pictDate + 'T' + pictHour + ':' + pictMin + ':' + pictSec + '.000Z';

      const pictDateObj = new Date(pictDateString);

      const hUnit = pictDateObj.getHours();
      const mUnit = checkTime(pictDateObj.getMinutes());
      const sUnit = checkTime(pictDateObj.getSeconds());
      const dayUnit = pictDateObj.getDate();
      const monthUnit = pictDateObj.getMonth() + 1;
      const yearUnit = pictDateObj.getFullYear();

      const formattedPictTime = `${monthUnit}/${dayUnit}/${yearUnit} ${hUnit}:${mUnit}:${sUnit}`;

      pictDateString = t('pages.dashboards.sensorData.imageTimestamp');

      return {
        label: pictDateString,
        time: formattedPictTime,
        url: `${imageUrl}/${address}`,
      };
    } else {
      return {
        label: t('pages.dashboards.sensorData.noImageAvailable'),
        url: `${imageUrl}/null`,
      };
    }
  };

  const formatFloatMetric = (value: string | null, fractionDigits = 2) => {
    const formattedValue = parseFloatMetric(value);
    if (formattedValue === null) {
      return t('common.notAvailable');
    }
    return formattedValue.toFixed(fractionDigits);
  };

  return {
    getDeviceType,
    getGatewayType,
    getSdiData,
    getDepth1,
    getFfi1,
    getDrInd,
    getDepthInd,
    getImage,
    getSignalStrength,
    formatFloatMetric,
  };
};
