import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid, Legend } from 'recharts';
import dayjs from 'dayjs';
import { celsiusToFahrenheit } from '../utils';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CHART_COLOR_MAP } from '../../../constants/chartColors';

export const TemperatureChart: React.FC<SensorChartProps> = ({ data, isLoading }) => {
  const { t } = useTranslation();
  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds: ['temperatureCelcius', 'temperatureFahrenheit'],
  });

  const temperatureData = useMemo(() => {
    if (!data || !data['h2oTemp']) return [];

    return data['h2oTemp'].map((d) => ({
      timestamp: d.ts,
      temperatureCelcius: d.value != undefined ? parseFloat(d.value) : null,
      temperatureFahrenheit: d.value != undefined ? celsiusToFahrenheit(parseFloat(d.value)) : null,
    }));
  }, [data]);

  return (
    <ChartContainer isLoading={isLoading} title={t('pages.dashboards.temperature')}>
      <LineChart data={temperatureData} margin={{ bottom: 40 }} style={{ padding: '0.5rem' }}>
        <CartesianGrid yAxisId={activeLines.has('temperatureFahrenheit') ? 'fahrenheitAxis' : 'celciusAxis'} />
        <CustomYAxis
          yAxisId="fahrenheitAxis"
          label={{
            value: `${t('pages.dashboards.waterTemperature')} (°F)`,
          }}
          minValue={Math.min(...temperatureData.map((d) => d.temperatureFahrenheit ?? Infinity))}
          maxValue={Math.max(...temperatureData.map((d) => d.temperatureFahrenheit ?? -Infinity))}
          hide={!activeLines.has('temperatureFahrenheit')}
        />
        <CustomLine
          yAxisId="fahrenheitAxis"
          dataKey="temperatureFahrenheit"
          stroke={CHART_COLOR_MAP.temperatureFahrenheit}
          hide={!activeLines.has('temperatureFahrenheit')}
        />

        <CustomYAxis
          yAxisId="celciusAxis"
          label={{
            value: `${t('pages.dashboards.waterTemperature')} (°C)`,
          }}
          minValue={Math.min(...temperatureData.map((d) => d.temperatureCelcius ?? Infinity))}
          maxValue={Math.max(...temperatureData.map((d) => d.temperatureCelcius ?? -Infinity))}
          ticksCount={5}
          orientation="right"
          hide={!activeLines.has('temperatureCelcius')}
        />
        <CustomLine
          yAxisId="celciusAxis"
          dataKey="temperatureCelcius"
          stroke={CHART_COLOR_MAP.temperatureCelsius}
          hide={!activeLines.has('temperatureCelcius')}
        />

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (!value) return [];
            if (name === 'temperatureFahrenheit')
              return [`${value.toFixed(2)}`, `${t('pages.dashboards.waterTemperature')} (°F)`];
            if (name === 'temperatureCelcius')
              return [`${value.toFixed(2)}`, `${t('pages.dashboards.waterTemperature')} (°C)`];
            return [`${value.toFixed(2)}`, name];
          }}
        />
        <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};
