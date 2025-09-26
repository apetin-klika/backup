import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Box, CircularProgress, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { chartLabelStyle } from './constants';

export const BarometricPressureChart: React.FC<SensorChartProps> = ({ data, isLoading }) => {
  const { t } = useTranslation();

  const pressureData = useMemo(() => {
    if (!data || !data['baro']) return [];

    return data['baro'].map((d) => ({
      timestamp: d.ts,
      pressure: d.value ? parseFloat(d.value) : null,
    }));
  }, [data]);

  return (
    <Box sx={{ width: '100%', height: '400px', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {t('pages.dashboards.sensorData.barometricPressure')}
      </Typography>
      {isLoading ? (
        <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={pressureData} margin={{ bottom: 40, right: 40 }}>
            <CartesianGrid />
            <YAxis
              label={{
                value: `${t('pages.dashboards.sensorData.barometricPressure')} (mbar)`,
                angle: -90,
                position: 'center',
                ...chartLabelStyle,
              }}
              width={100}
              tickLine={false}
              allowDecimals
            />
            <Line type="monotone" dataKey="pressure" stroke="#fbcc14" strokeWidth={3} />
            <CommonChartComponents />
            <Tooltip
              labelFormatter={(ts) => dayjs(ts).format('YYYY-MM-DD HH:mm:ss')}
              formatter={(value: number) => `${value} mbar`}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Box>
  );
};
