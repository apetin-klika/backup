import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CHART_COLOR_MAP } from '../../../constants/chartColors';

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
      <LineChart data={pressureData} margin={{ bottom: 40, right: 40 }} style={{ padding: '0.5rem' }}>
        <CartesianGrid />
        <CustomYAxis
          label={{
            value: `${t('pages.dashboards.sensorData.barometricPressure')} (mbar)`,
          }}
          allowDecimals={false}
          minValue={Math.min(...pressureData.map((d) => d.pressure ?? Infinity))}
          maxValue={Math.max(...pressureData.map((d) => d.pressure ?? -Infinity))}
        />
        <CustomLine dataKey="pressure" stroke={CHART_COLOR_MAP.barometricPressure} />
        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number) => `${value} mbar`}
        />
      </LineChart>
    </ChartContainer>
  );
};
