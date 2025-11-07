import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid, Legend } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CHART_COLOR_MAP } from '../../../constants/chartColors';

export const BatteryVoltageSignalStrengthChart: React.FC<SensorChartProps> = ({ data, isLoading }) => {
  const { t } = useTranslation();
  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds: ['batteryVoltage', 'signalStrength'],
  });

  const batteryVoltageData = useMemo(() => {
    if (!data) return [];

    const reducedData = [
      ...(data?.['battery'] || []).map((d) => ({ ...d, type: 'battery' })),
      ...(data?.['rssi'] || []).map((d) => ({ ...d, type: 'rssi' })),
    ].reduce((acc, curr) => {
      if (acc.has(curr.ts)) {
        acc.set(curr.ts, {
          batteryVoltage:
            curr.type === 'battery' && curr.value ? parseFloat(curr.value) : acc.get(curr.ts)?.batteryVoltage || null,
          signalStrength:
            curr.type === 'rssi' && curr.value ? parseFloat(curr.value) : acc.get(curr.ts)?.signalStrength || null,
        });
      } else {
        acc.set(curr.ts, {
          batteryVoltage: curr.type === 'battery' && curr.value ? parseFloat(curr.value) : null,
          signalStrength: curr.type === 'rssi' && curr.value ? parseFloat(curr.value) : null,
        });
      }
      return acc;
    }, new Map<number, { batteryVoltage: number | null; signalStrength: number | null }>());

    return Array.from(reducedData.entries()).map((d) => ({
      timestamp: d[0],
      batteryVoltage: d[1].batteryVoltage,
      signalStrength: d[1].signalStrength,
    }));
  }, [data]);

  return (
    <ChartContainer isLoading={isLoading} title={t('pages.dashboards.sensorData.batteryVoltageSignalStrength')}>
      <LineChart data={batteryVoltageData} margin={{ bottom: 40, top: 5 }} style={{ padding: '0.5rem' }}>
        <CartesianGrid yAxisId="voltageAxis" />
        <CustomYAxis
          yAxisId="voltageAxis"
          label={{
            value: `${t('pages.dashboards.sensorData.batteryVoltage')} (Volts)`,
          }}
          minValue={Math.min(...batteryVoltageData.map((d) => d.batteryVoltage ?? Infinity))}
          maxValue={Math.max(...batteryVoltageData.map((d) => d.batteryVoltage ?? -Infinity))}
          hide={!activeLines.has('batteryVoltage')}
        />
        <CustomLine
          yAxisId="voltageAxis"
          dataKey="batteryVoltage"
          stroke={CHART_COLOR_MAP.batteryVoltage}
          hide={!activeLines.has('batteryVoltage')}
        />

        <CartesianGrid yAxisId="signalAxis" />
        <CustomYAxis
          yAxisId="signalAxis"
          label={{
            value: `${t('pages.dashboards.sensorData.signalStrength')} (dB)`,
          }}
          minValue={Math.min(...batteryVoltageData.map((d) => d.signalStrength ?? Infinity))}
          maxValue={Math.max(...batteryVoltageData.map((d) => d.signalStrength ?? -Infinity))}
          allowDecimals={false}
          orientation="right"
          hide={!activeLines.has('signalStrength')}
        />
        <CustomLine
          yAxisId="signalAxis"
          dataKey="signalStrength"
          stroke={CHART_COLOR_MAP.signalStrength}
          hide={!activeLines.has('signalStrength')}
        />

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (value == undefined) return [];

            if (name === 'batteryVoltage')
              return [`${value.toFixed(2)} V`, t('pages.dashboards.sensorData.batteryVoltage')];
            if (name === 'signalStrength')
              return [`${value.toFixed(2)} dB`, t('pages.dashboards.sensorData.signalStrength')];
            return [value, name];
          }}
        />
        <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};
