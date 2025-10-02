import React, { useMemo } from 'react';
import { LineChart, Line, Tooltip, CartesianGrid, Legend } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { ChartContainer } from './ChartContainer';
import { CustomYAxis } from './CustomYAxis';

export const DepthsChart: React.FC<SensorChartProps> = ({ data, isLoading }) => {
  const { t } = useTranslation();
  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds: ['depth1', 'anyAlert'],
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
          anyAlert: curr.type === 'alert' ? 1 : null,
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

  const showAlertAxis = !activeLines.has('depth1') && activeLines.has('anyAlert');

  return (
    <ChartContainer
      isLoading={isLoading}
      title={`${t('pages.dashboards.sensorData.depths')}, ${t('pages.dashboards.sensorData.alertIndicator')}`}
    >
      <LineChart data={depthsData} margin={{ bottom: 40 }}>
        <CartesianGrid yAxisId="depthAxis" />
        {activeLines.has('depth1') && (
          <CustomYAxis
            yAxisId="depthAxis"
            label={{
              value: `${t('pages.dashboards.sensorData.depthReading')} (in)`,
            }}
            domain={[(dataMin) => dataMin - 1, (dataMax) => dataMax + 1]}
          />
        )}
        <Line
          yAxisId="depthAxis"
          type="monotone"
          dataKey="depth1"
          stroke="#2196f3"
          strokeWidth={3}
          hide={!activeLines.has('depth1')}
        />

        <CartesianGrid yAxisId="depthMmAxis" />
        {activeLines.has('depthMm') && (
          <CustomYAxis
            yAxisId="depthMmAxis"
            label={{
              value: `${t('pages.dashboards.sensorData.depth')} (mm)`,
            }}
            domain={[(dataMin) => Math.floor(dataMin) - 1, (dataMax) => Math.ceil(dataMax) + 1]}
          />
        )}
        <Line
          yAxisId="depthMmAxis"
          type="monotone"
          dataKey="depthMm"
          stroke="#9c27b0"
          strokeWidth={3}
          hide={!activeLines.has('depthMm')}
        />

        <CartesianGrid yAxisId="mslAxis" />
        <CustomYAxis
          yAxisId="mslAxis"
          label={{
            value: `MSL ${t('pages.dashboards.sensorData.depth')} (ft)`,
          }}
          orientation="right"
          hide={!activeLines.has('msl')}
        />
        <Line
          yAxisId="mslAxis"
          type="monotone"
          dataKey="msl"
          stroke="#364ef3"
          strokeOpacity={0.78}
          fillOpacity={0.78}
          strokeWidth={3}
          hide={!activeLines.has('msl')}
        />

        <CartesianGrid yAxisId="alertAxis" />
        {showAlertAxis && (
          <CustomYAxis
            yAxisId="alertAxis"
            label={{
              value: t('pages.dashboards.sensorData.alertIndicator'),
            }}
            ticks={[0, 1, 2]}
          />
        )}
        <Line
          yAxisId={activeLines.has('depth1') ? 'depthAxis' : 'alertAxis'}
          type="monotone"
          dataKey="anyAlert"
          stroke="#ff0000"
          strokeWidth={3}
          hide={!activeLines.has('anyAlert')}
        />

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(ts) => dayjs(ts).format('YYYY-MM-DD HH:mm:ss')}
          formatter={(value: number, name: string) => {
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
