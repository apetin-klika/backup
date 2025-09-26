import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Box, CircularProgress, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './CommonChartComponents';
import { chartLabelStyle } from './constants';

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
      ...[...(data?.['ffi1'] || []), ...(data?.['drInd'] || []), ...(data?.['depthInd'] || [])].map((d) => ({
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
          anyAlert: curr.type === 'alert' ? 1 : acc.get(curr.ts)?.anyAlert || null,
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

  return (
    <Box sx={{ width: '100%', height: '400px', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {`${t('pages.dashboards.sensorData.depths')}, ${t('pages.dashboards.sensorData.alertIndicator')}`}
      </Typography>
      {isLoading ? (
        <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={depthsData} margin={{ bottom: 40 }}>
            <CartesianGrid yAxisId="depthAxis" />
            {activeLines.has('depth1') && (
              <YAxis
                yAxisId="depthAxis"
                label={{
                  value: `${t('pages.dashboards.sensorData.depthReading')} (in)`,
                  angle: -90,
                  position: 'center',
                  ...chartLabelStyle,
                }}
                width={100}
                tickLine={false}
                allowDecimals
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
              <YAxis
                yAxisId="depthMmAxis"
                label={{
                  value: `${t('pages.dashboards.sensorData.depth')} (mm)`,
                  angle: -90,
                  position: 'center',
                  ...chartLabelStyle,
                }}
                width={100}
                tickLine={false}
                allowDecimals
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
            <YAxis
              yAxisId="mslAxis"
              label={{
                value: `MSL ${t('pages.dashboards.sensorData.depth')} (ft)`,
                angle: -90,
                position: 'center',
                ...chartLabelStyle,
              }}
              width={100}
              tickLine={false}
              allowDecimals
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
            {activeLines.has('anyAlert') && (
              <YAxis
                yAxisId="alertAxis"
                label={{
                  value: t('pages.dashboards.sensorData.alertIndicator'),
                  angle: -90,
                  position: 'center',
                  ...chartLabelStyle,
                }}
                width={100}
                ticks={[0, 1, 2]}
                tickLine={false}
                allowDecimals
              />
            )}
            <Line
              yAxisId="alertAxis"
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
                  return [
                    value === 1 ? t('common.yes') : t('common.no'),
                    t('pages.dashboards.sensorData.alertIndicator'),
                  ];
                return [`${value.toFixed(2)} in`, t('pages.dashboards.sensorData.depthReading')];
              }}
            />
            <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} formatter={renderColorfulLegendText} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Box>
  );
};
