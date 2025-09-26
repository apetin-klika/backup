import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Box, CircularProgress, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { chartLabelStyle } from './constants';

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
    <Box sx={{ width: '100%', height: '400px', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {t('pages.dashboards.sensorData.batteryVoltageSignalStrength')}
      </Typography>
      {isLoading ? (
        <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={batteryVoltageData} margin={{ bottom: 40 }}>
            <CartesianGrid yAxisId="voltageAxis" />
            <YAxis
              yAxisId="voltageAxis"
              label={{
                value: `${t('pages.dashboards.sensorData.batteryVoltage')} (Volts)`,
                angle: -90,
                position: 'center',
                ...chartLabelStyle,
              }}
              width={100}
              tickLine={false}
              allowDecimals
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
            <YAxis
              yAxisId="signalAxis"
              label={{
                value: `${t('pages.dashboards.sensorData.signalStrength')} (dB)`,
                angle: -90,
                position: 'center',
                ...chartLabelStyle,
              }}
              width={100}
              tickLine={false}
              allowDecimals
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
        </ResponsiveContainer>
      )}
    </Box>
  );
};
