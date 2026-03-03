import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CollapsibleLegend } from './components/CollapsibleLegend';
import { CHART_COLOR_MAP, getDeviceComparisonColor } from '../../../utils/chartUtils';
import { mergeMultiDeviceTimeseries } from './multiDeviceUtils';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

const BatteryVoltageSignalStrengthChartComponent: React.FC<SensorChartProps> = ({
  data,
  isLoading,
  multiDeviceData,
  deviceNames,
  initialActiveLines,
  onActiveLinesChange,
}) => {
  const { t } = useTranslation();

  const isMultiDevice = multiDeviceData && Object.keys(multiDeviceData).length > 1;
  const actualMultiDeviceData = isMultiDevice ? multiDeviceData : undefined;

  const chartIds = useMemo(() => {
    if (isMultiDevice && actualMultiDeviceData) {
      const ids: string[] = [];
      Object.keys(actualMultiDeviceData).forEach((deviceId) => {
        ids.push(`${deviceId}_battery`, `${deviceId}_rssi`);
      });
      return ids;
    }
    return ['batteryVoltage', 'signalStrength'];
  }, [isMultiDevice, actualMultiDeviceData]);

  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds,
    initialActiveLines,
    onActiveLinesChange,
  });

  const batteryVoltageData = useMemo(() => {
    // Multi-device mode - use optimized merge utility
    if (isMultiDevice && actualMultiDeviceData) {
      return mergeMultiDeviceTimeseries(actualMultiDeviceData, ['battery', 'rssi'], (key, value, deviceId) => ({
        [`${deviceId}_${key}`]: parseFloatMetric(value),
      }));
    }

    // Single device mode (original)
    if (!data) return [];

    const reducedData = [
      ...(data?.['battery'] || []).map((d) => ({ ...d, type: 'battery' })),
      ...(data?.['rssi'] || []).map((d) => ({ ...d, type: 'rssi' })),
    ].reduce((acc, curr) => {
      const parsedValue = parseFloatMetric(curr.value);
      if (acc.has(curr.ts)) {
        acc.set(curr.ts, {
          batteryVoltage:
            curr.type === 'battery' && parsedValue != null ? parsedValue : (acc.get(curr.ts)?.batteryVoltage ?? null),
          signalStrength:
            curr.type === 'rssi' && parsedValue != null ? parsedValue : (acc.get(curr.ts)?.signalStrength ?? null),
        });
      } else {
        acc.set(curr.ts, {
          batteryVoltage: curr.type === 'battery' && parsedValue != null ? parsedValue : null,
          signalStrength: curr.type === 'rssi' && parsedValue != null ? parsedValue : null,
        });
      }
      return acc;
    }, new Map<number, { batteryVoltage: number | null; signalStrength: number | null }>());

    return Array.from(reducedData.entries()).map((d) => ({
      timestamp: d[0],
      batteryVoltage: d[1].batteryVoltage,
      signalStrength: d[1].signalStrength,
    }));
  }, [data, isMultiDevice, actualMultiDeviceData]);

  // Memoize min/max calculations to prevent recalculation on legend clicks
  const batteryRssiMinMax = useMemo(() => {
    if (!batteryVoltageData.length) return { minBattery: 0, maxBattery: 100, minRssi: -120, maxRssi: 0 };

    if (isMultiDevice && actualMultiDeviceData) {
      let minBattery = Infinity,
        maxBattery = -Infinity,
        minRssi = Infinity,
        maxRssi = -Infinity;
      const deviceIds = Object.keys(actualMultiDeviceData);

      batteryVoltageData.forEach((d) => {
        deviceIds.forEach((id) => {
          const battery = d[`${id}_battery`];
          const rssi = d[`${id}_rssi`];
          if (battery != null) {
            if (battery < minBattery) minBattery = battery;
            if (battery > maxBattery) maxBattery = battery;
          }
          if (rssi != null) {
            if (rssi < minRssi) minRssi = rssi;
            if (rssi > maxRssi) maxRssi = rssi;
          }
        });
      });

      return {
        minBattery: minBattery === Infinity ? 0 : minBattery,
        maxBattery: maxBattery === -Infinity ? 100 : maxBattery,
        minRssi: minRssi === Infinity ? -120 : minRssi,
        maxRssi: maxRssi === -Infinity ? 0 : maxRssi,
      };
    }

    // Single device mode
    let minBattery = Infinity,
      maxBattery = -Infinity,
      minRssi = Infinity,
      maxRssi = -Infinity;
    batteryVoltageData.forEach((d) => {
      if (d.batteryVoltage != null) {
        if (d.batteryVoltage < minBattery) minBattery = d.batteryVoltage;
        if (d.batteryVoltage > maxBattery) maxBattery = d.batteryVoltage;
      }
      if (d.signalStrength != null) {
        if (d.signalStrength < minRssi) minRssi = d.signalStrength;
        if (d.signalStrength > maxRssi) maxRssi = d.signalStrength;
      }
    });

    return {
      minBattery: minBattery === Infinity ? 0 : minBattery,
      maxBattery: maxBattery === -Infinity ? 100 : maxBattery,
      minRssi: minRssi === Infinity ? -120 : minRssi,
      maxRssi: maxRssi === -Infinity ? 0 : maxRssi,
    };
  }, [batteryVoltageData, isMultiDevice, actualMultiDeviceData]);

  return (
    <ChartContainer isLoading={isLoading} title={t('pages.dashboards.sensorData.batteryVoltageSignalStrength')}>
      <LineChart data={batteryVoltageData} margin={{ bottom: 40, top: 5 }} style={{ padding: '0.5rem' }}>
        {/* Multi-device mode: render battery and signal strength lines for each device */}
        {isMultiDevice &&
          actualMultiDeviceData &&
          Object.keys(actualMultiDeviceData).map((deviceId, index) => {
            const deviceName = deviceNames?.[deviceId] || `Device ${index + 1}`;
            const color = getDeviceComparisonColor(index);
            const batteryKey = `${deviceId}_battery`;
            const rssiKey = `${deviceId}_rssi`;

            return (
              <React.Fragment key={deviceId}>
                <CartesianGrid yAxisId="voltageAxis" />
                <CustomYAxis
                  yAxisId="voltageAxis"
                  label={{ value: `${t('pages.dashboards.sensorData.batteryVoltage')} (Volts)` }}
                  minValue={batteryRssiMinMax.minBattery}
                  maxValue={batteryRssiMinMax.maxBattery}
                  hide={!activeLines.has(batteryKey)}
                />
                <CustomLine
                  yAxisId="voltageAxis"
                  dataKey={batteryKey}
                  stroke={color}
                  name={`${deviceName} - Battery (V)`}
                  hide={!activeLines.has(batteryKey)}
                  isMultiDeviceMode={true}
                />

                <CartesianGrid yAxisId="signalAxis" />
                <CustomYAxis
                  yAxisId="signalAxis"
                  label={{ value: `${t('pages.dashboards.sensorData.signalStrength')} (dB)` }}
                  minValue={batteryRssiMinMax.minRssi}
                  maxValue={batteryRssiMinMax.maxRssi}
                  allowDecimals={false}
                  orientation="right"
                  hide={!activeLines.has(rssiKey)}
                />
                <CustomLine
                  yAxisId="signalAxis"
                  dataKey={rssiKey}
                  opacity={0.7}
                  stroke={color}
                  name={`${deviceName} - Signal (dB)`}
                  hide={!activeLines.has(rssiKey)}
                  isMultiDeviceMode={true}
                />
              </React.Fragment>
            );
          })}

        {/* Single device mode: original behavior */}
        {!isMultiDevice && (
          <>
            <CartesianGrid yAxisId="voltageAxis" />
            <CustomYAxis
              yAxisId="voltageAxis"
              label={{ value: `${t('pages.dashboards.sensorData.batteryVoltage')} (Volts)` }}
              minValue={batteryRssiMinMax.minBattery}
              maxValue={batteryRssiMinMax.maxBattery}
              hide={!activeLines.has('batteryVoltage')}
            />
            <CustomLine
              yAxisId="voltageAxis"
              dataKey="batteryVoltage"
              stroke={CHART_COLOR_MAP.batteryVoltage}
              hide={!activeLines.has('batteryVoltage')}
              isMultiDeviceMode={false}
            />

            <CartesianGrid yAxisId="signalAxis" />
            <CustomYAxis
              yAxisId="signalAxis"
              label={{ value: `${t('pages.dashboards.sensorData.signalStrength')} (dB)` }}
              minValue={batteryRssiMinMax.minRssi}
              maxValue={batteryRssiMinMax.maxRssi}
              allowDecimals={false}
              orientation="right"
              hide={!activeLines.has('signalStrength')}
            />
            <CustomLine
              yAxisId="signalAxis"
              dataKey="signalStrength"
              stroke={CHART_COLOR_MAP.signalStrength}
              hide={!activeLines.has('signalStrength')}
              isMultiDeviceMode={false}
            />
          </>
        )}

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (value == null) return [];

            // Multi-device mode formatting
            if (isMultiDevice && name.includes('_battery')) {
              return [`${value.toFixed(2)} V`, name.replace(/_battery$/, '')];
            }
            if (isMultiDevice && name.includes('_rssi')) {
              return [`${value.toFixed(2)} dB`, name.replace(/_rssi$/, '')];
            }

            // Single device mode formatting
            if (name === 'batteryVoltage')
              return [`${value.toFixed(2)} V`, t('pages.dashboards.sensorData.batteryVoltage')];
            if (name === 'signalStrength')
              return [`${value.toFixed(2)} dB`, t('pages.dashboards.sensorData.signalStrength')];
            return [value, name];
          }}
        />
        <CollapsibleLegend onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const BatteryVoltageSignalStrengthChart = React.memo(
  BatteryVoltageSignalStrengthChartComponent,
  (prevProps, nextProps) => {
    return (
      prevProps.isLoading === nextProps.isLoading &&
      prevProps.data === nextProps.data &&
      prevProps.multiDeviceData === nextProps.multiDeviceData &&
      prevProps.deviceNames === nextProps.deviceNames
    );
  },
);
