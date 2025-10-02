import React, { useMemo } from 'react';
import { LineChart, Line, Tooltip, CartesianGrid, Legend } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { ChartContainer } from './ChartContainer';
import { CustomYAxis } from './CustomYAxis';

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
      <LineChart data={batteryVoltageData} margin={{ bottom: 40, top: 5 }}>
        <CartesianGrid yAxisId="voltageAxis" />
        <CustomYAxis
          yAxisId="voltageAxis"
          label={{
            value: `${t('pages.dashboards.sensorData.batteryVoltage')} (Volts)`,
          }}
          domain={[(dataMin) => Number((dataMin - 0.1).toFixed(1)), (dataMax) => Number((dataMax + 0.1).toFixed(1))]}
          hide={!activeLines.has('batteryVoltage')}
        />
        <Line
          yAxisId="voltageAxis"
          type="monotone"
          dataKey="batteryVoltage"
          stroke="#1f496a"
          strokeWidth={3}
          hide={!activeLines.has('batteryVoltage')}
        />

        <CartesianGrid yAxisId="signalAxis" />
        <CustomYAxis
          yAxisId="signalAxis"
          label={{
            value: `${t('pages.dashboards.sensorData.signalStrength')} (dB)`,
          }}
          allowDecimals={false}
          domain={[(dataMin) => dataMin - 1, (dataMax) => dataMax + 1]}
          orientation="right"
          hide={!activeLines.has('signalStrength')}
        />
        <Line
          yAxisId="signalAxis"
          type="monotone"
          dataKey="signalStrength"
          stroke="#b2b3b2"
          strokeWidth={3}
          hide={!activeLines.has('signalStrength')}
        />

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(ts) => dayjs(ts).format('YYYY-MM-DD HH:mm:ss')}
          formatter={(value: number, name: string) => {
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
