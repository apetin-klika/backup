import React, { useMemo } from 'react';
import { LineChart, Line, Tooltip, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { ChartContainer } from './ChartContainer';
import { CustomYAxis } from './CustomYAxis';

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
    <ChartContainer isLoading={isLoading} title={t('pages.dashboards.sensorData.barometricPressure')}>
      <LineChart data={pressureData} margin={{ bottom: 40 }}>
        <CartesianGrid />
        <CustomYAxis
          label={{
            value: `${t('pages.dashboards.sensorData.barometricPressure')} (mbar)`,
          }}
          domain={[(dataMin) => dataMin - 1, (dataMax) => dataMax + 1]}
        />
        <Line type="monotone" dataKey="pressure" stroke="#fbcc14" strokeWidth={3} />
        <CommonChartComponents />
        <Tooltip
          labelFormatter={(ts) => dayjs(ts).format('YYYY-MM-DD HH:mm:ss')}
          formatter={(value: number) => `${value} mbar`}
        />
      </LineChart>
    </ChartContainer>
  );
};
