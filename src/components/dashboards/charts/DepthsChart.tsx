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

export const DepthsChart: React.FC<SensorChartProps> = ({ data, isLoading }) => {
  const { t } = useTranslation();
  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds: ['depth1', 'anyAlert', 'msl'],
  });

  const depthsData = useMemo(() => {
    if (!data) return [];

    const reducedData = [
      ...(data?.['depth1'] || []).map((d) => ({ ...d, type: 'depth1' })),
      ...(data?.['NAVD88D1'] || []).map((d) => ({ ...d, type: 'NAVD88D1' })),
      ...(data?.['depthInd'] || []).map((d) => ({
        ...d,
        type: 'alert',
      })),
    ].reduce((acc, curr) => {
      if (acc.has(curr.ts)) {
        acc.set(curr.ts, {
          depth1: curr.type === 'depth1' && curr.value ? parseFloat(curr.value) : acc.get(curr.ts)?.depth1 || null,
          depthMm:
            curr.type === 'depth1' && curr.value ? parseFloat(curr.value) * 25.4 : acc.get(curr.ts)?.depthMm || null,
          msl: curr.type === 'NAVD88D1' && curr.value ? parseFloat(curr.value) / 12 : acc.get(curr.ts)?.msl || null,
          anyAlert: curr.type === 'alert' && curr.value === '1' ? 1 : acc.get(curr.ts)?.anyAlert || null,
        });
      } else {
        acc.set(curr.ts, {
          depth1: curr.type === 'depth1' && curr.value ? parseFloat(curr.value) : null,
          depthMm: curr.type === 'depth1' && curr.value ? parseFloat(curr.value) * 25.4 : null,
          msl: curr.type === 'NAVD88D1' && curr.value ? parseFloat(curr.value) / 12 : null,
          anyAlert: curr.type === 'alert' && curr.value === '1' ? 1 : null,
        });
      }
      return acc;
    }, new Map<number, { depth1: number | null; depthMm: number | null; msl: number | null; anyAlert: number | null }>());

    return Array.from(reducedData.entries()).map((d) => ({
      timestamp: d[0],
      depth1: d[1].depth1,
      depthMm: d[1].depthMm,
      msl: d[1].msl,
      anyAlert: d[1].anyAlert,
    }));
  }, [data]);

  return (
    <ChartContainer
      isLoading={isLoading}
      title={`${t('pages.dashboards.sensorData.depths')}, ${t('pages.dashboards.sensorData.alertIndicator')}`}
    >
      <LineChart data={depthsData} margin={{ bottom: 40 }} style={{ padding: '0.5rem' }}>
        <CartesianGrid yAxisId="depthAxis" />
        {activeLines.has('depth1') && (
          <CustomYAxis
            yAxisId="depthAxis"
            label={{
              value: `${t('pages.dashboards.sensorData.depthReading')} (in)`,
            }}
            minValue={Math.min(...depthsData.map((d) => d.depth1 ?? Infinity))}
            maxValue={Math.max(...depthsData.map((d) => d.depth1 ?? -Infinity))}
          />
        )}
        <CustomLine yAxisId="depthAxis" dataKey="depth1" stroke={CHART_COLOR_MAP.depth} hide={!activeLines.has('depth1')} />

        <CartesianGrid yAxisId="depthMmAxis" />
        {activeLines.has('depthMm') && (
          <CustomYAxis
            yAxisId="depthMmAxis"
            label={{
              value: `${t('pages.dashboards.sensorData.depth')} (mm)`,
            }}
            minValue={Math.min(...depthsData.map((d) => d.depthMm ?? Infinity))}
            maxValue={Math.max(...depthsData.map((d) => d.depthMm ?? -Infinity))}
          />
        )}
        <CustomLine yAxisId="depthMmAxis" dataKey="depthMm" stroke={CHART_COLOR_MAP.depthMm} hide={!activeLines.has('depthMm')} />

        <CartesianGrid yAxisId="mslAxis" />
        <CustomYAxis
          yAxisId="mslAxis"
          label={{
            value: `MSL ${t('pages.dashboards.sensorData.depth')} (ft)`,
          }}
          minValue={Math.min(...depthsData.map((d) => d.msl ?? Infinity))}
          maxValue={Math.max(...depthsData.map((d) => d.msl ?? -Infinity))}
          orientation="right"
          hide={!activeLines.has('msl')}
        />
        <CustomLine
          yAxisId="mslAxis"
          dataKey="msl"
          stroke={CHART_COLOR_MAP.msl}
          strokeOpacity={0.78}
          fillOpacity={0.78}
          hide={!activeLines.has('msl')}
        />

        <CartesianGrid yAxisId="alertAxis" />
        <CustomYAxis
          yAxisId="alertAxis"
          label={{
            value: t('pages.dashboards.sensorData.alertIndicator'),
          }}
          hide={true}
          width={1}
          orientation="right"
          type="number"
        />
        <CustomLine yAxisId={'alertAxis'} dataKey="anyAlert" stroke={CHART_COLOR_MAP.alert} hide={!activeLines.has('anyAlert')} />

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (value == undefined) return [];
            if (name === 'msl') return [`${value.toFixed(2)} ft`, `MSL ${t('pages.dashboards.sensorData.depth')}`];
            if (name === 'depthMm') return [`${value.toFixed(2)} mm`, t('pages.dashboards.sensorData.depth')];
            if (name === 'anyAlert')
              return [value === 1 ? t('common.yes') : t('common.no'), t('pages.dashboards.sensorData.alertIndicator')];
            return [`${value.toFixed(2)} in`, t('pages.dashboards.sensorData.depthReading')];
          }}
        />
        <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};
