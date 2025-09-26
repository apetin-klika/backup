import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Box, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { celsiusToFahrenheit } from '../utils';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { chartLabelStyle } from './constants';

export const TemperatureChart: React.FC<SensorChartProps> = ({ data }) => {
  const { t } = useTranslation();
  const { activeLines, handleLegendClick } = useSensorChart({
    chartIds: ['temperatureCelcius', 'temperatureFahrenheit'],
  });

  const temperatureData = useMemo(() => {
    if (!data || !data['h2oTemp']) return [];

    return data['h2oTemp'].map((d) => ({
      timestamp: d.ts,
      temperatureCelcius: d.value ? parseFloat(d.value) : null,
      temperatureFahrenheit: d.value ? celsiusToFahrenheit(parseFloat(d.value)) : null,
    }));
  }, [data]);

  return (
    <Box sx={{ width: '100%', height: '400px', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {t('pages.dashboards.temperature')}
      </Typography>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={temperatureData} margin={{ bottom: 40, right: 40 }}>
          <CartesianGrid yAxisId="fahrenheitAxis" />
          <YAxis
            yAxisId="fahrenheitAxis"
            label={{
              value: `${t('pages.dashboards.waterTemperature')} (°F)`,
              angle: -90,
              position: 'center',
              ...chartLabelStyle,
            }}
            width={100}
            tickLine={false}
            allowDecimals
            hide={!activeLines.has('temperatureFahrenheit')}
          />
          <Line
            yAxisId="fahrenheitAxis"
            type="monotone"
            dataKey="temperatureFahrenheit"
            stroke="#06ffa7"
            strokeWidth={3}
            hide={!activeLines.has('temperatureFahrenheit')}
          />

          <CartesianGrid yAxisId="celciusAxis" />
          <YAxis
            yAxisId="celciusAxis"
            label={{
              value: `${t('pages.dashboards.waterTemperature')} (°C)`,
              angle: -90,
              position: 'center',
              ...chartLabelStyle,
            }}
            width={100}
            tickLine={false}
            allowDecimals
            orientation="right"
            hide={!activeLines.has('temperatureCelcius')}
          />
          <Line
            yAxisId="celciusAxis"
            type="monotone"
            dataKey="temperatureCelcius"
            stroke="#4b5faf"
            strokeWidth={3}
            hide={!activeLines.has('temperatureCelcius')}
          />

          <CommonChartComponents />
          <Tooltip
            labelFormatter={(ts) => dayjs(ts).format('YYYY-MM-DD HH:mm:ss')}
            formatter={(value: number) => `${value} °C`}
          />
          <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};
