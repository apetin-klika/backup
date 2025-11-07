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

export const RainfallIntensityChart: React.FC<SensorChartProps> = ({ data, isLoading }) => {
  const { t } = useTranslation();
  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds: ['rainfall', 'intensity'],
  });

  const rainfallIntensityData = useMemo(() => {
    if (!data) return [];

    const reducedData = [
      ...(data?.['rainfall'] || []).map((d) => ({ ...d, type: 'rainfall' })),
      ...(data?.['intensity'] || []).map((d) => ({ ...d, type: 'intensity' })),
      ...(data?.['tips'] || []).map((d) => ({ ...d, type: 'tips' })),
    ].reduce((acc, curr) => {
      if (acc.has(curr.ts)) {
        acc.set(curr.ts, {
          rainfall:
            curr.type === 'rainfall' && curr.value ? parseFloat(curr.value) : acc.get(curr.ts)?.rainfall || null,
          intensity:
            curr.type === 'intensity' && curr.value ? parseFloat(curr.value) : acc.get(curr.ts)?.intensity || null,
          tips: curr.type === 'tips' && curr.value ? parseFloat(curr.value) : acc.get(curr.ts)?.tips || null,
        });
      } else {
        acc.set(curr.ts, {
          rainfall: curr.type === 'rainfall' && curr.value ? parseFloat(curr.value) : null,
          intensity: curr.type === 'intensity' && curr.value ? parseFloat(curr.value) : null,
          tips: curr.type === 'tips' && curr.value ? parseFloat(curr.value) : null,
        });
      }
      return acc;
    }, new Map<number, { rainfall: number | null; intensity: number | null; tips: number | null }>());

    return Array.from(reducedData.entries()).map((d) => ({
      timestamp: d[0],
      rainfall: d[1].rainfall,
      intensity: d[1].intensity,
      tips: d[1].tips,
    }));
  }, [data]);

  return (
    <ChartContainer
      isLoading={isLoading}
      title={`${t('pages.dashboards.rainfall')}, ${t('pages.dashboards.intensity')}`}
    >
      <LineChart data={rainfallIntensityData} margin={{ bottom: 40, top: 5 }} style={{ padding: '0.5rem' }}>
        <CartesianGrid yAxisId="rainfallAxis" />
        <CustomYAxis
          yAxisId="rainfallAxis"
          label={{
            value: `${t('pages.dashboards.rainfall')} (in)`,
          }}
          minValue={Math.min(...rainfallIntensityData.map((d) => d.rainfall ?? Infinity))}
          maxValue={Math.max(...rainfallIntensityData.map((d) => d.rainfall ?? -Infinity))}
          hide={!activeLines.has('rainfall')}
        />
        <CustomLine yAxisId="rainfallAxis" dataKey="rainfall" stroke={CHART_COLOR_MAP.rainfall} hide={!activeLines.has('rainfall')} />

        <CartesianGrid yAxisId="tipsAxis" />
        <CustomYAxis
          yAxisId="tipsAxis"
          label={{
            value: `${t('pages.dashboards.tips')}`,
          }}
          minValue={Math.min(...rainfallIntensityData.map((d) => d.tips ?? Infinity))}
          maxValue={Math.max(...rainfallIntensityData.map((d) => d.tips ?? -Infinity))}
          hide={!activeLines.has('tips')}
        />
        <CustomLine yAxisId="tipsAxis" dataKey="tips" stroke={CHART_COLOR_MAP.tips} hide={!activeLines.has('tips')} />

        <CartesianGrid yAxisId="intensityAxis" />
        <CustomYAxis
          yAxisId="intensityAxis"
          label={{
            value: `${t('pages.dashboards.intensity')} (in/hr)`,
          }}
          minValue={Math.min(...rainfallIntensityData.map((d) => d.intensity ?? Infinity))}
          maxValue={Math.max(...rainfallIntensityData.map((d) => d.intensity ?? -Infinity))}
          orientation="right"
          hide={!activeLines.has('intensity')}
        />
        <CustomLine yAxisId="intensityAxis" dataKey="intensity" stroke={CHART_COLOR_MAP.intensity} hide={!activeLines.has('intensity')} />

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (!value) return [];
            if (name === 'rainfall') return [`${value.toFixed(2)} inches`, t('pages.dashboards.rainfall')];
            if (name === 'intensity') return [`${value.toFixed(2)} in/hr`, t('pages.dashboards.intensity')];
            if (name === 'tips') return [`${value.toFixed(2)}`, t('pages.dashboards.tips')];
            return [value, name];
          }}
        />
        <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};
