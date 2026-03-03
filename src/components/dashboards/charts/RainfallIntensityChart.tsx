import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CollapsibleLegend } from './components/CollapsibleLegend';
import { CHART_COLOR_MAP, getDeviceComparisonColor } from '../../../utils/chartUtils';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

export const RainfallIntensityChart: React.FC<SensorChartProps> = ({
  data,
  isLoading,
  multiDeviceData,
  deviceNames,
  initialActiveLines,
  onActiveLinesChange,
}) => {
  const { t } = useTranslation();

  const isMultiDevice = multiDeviceData && Object.keys(multiDeviceData).length > 1;
  const actualMultiDeviceData = isMultiDevice ? multiDeviceData : undefined;

  const chartIds = useMemo(() => {
    if (isMultiDevice && actualMultiDeviceData) {
      const ids: string[] = [];
      Object.keys(actualMultiDeviceData).forEach((deviceId) => {
        ids.push(`${deviceId}_rainfall`, `${deviceId}_intensity`, `${deviceId}_tips`);
      });
      return ids;
    }
    return ['rainfall', 'intensity', 'tips'];
  }, [isMultiDevice, actualMultiDeviceData]);

  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds,
    initialActiveLines,
    onActiveLinesChange,
  });

  const rainfallIntensityData = useMemo(() => {
    // Multi-device mode
    if (isMultiDevice && actualMultiDeviceData) {
      const allData: Record<number, { timestamp: number } & Record<string, number | null>> = {};

      Object.entries(actualMultiDeviceData).forEach(([deviceId, deviceData]) => {
        // Process rainfall
        (deviceData?.['rainfall'] || []).forEach((point) => {
          if (!allData[point.ts]) {
            allData[point.ts] = { timestamp: point.ts };
          }

          const rainfallValue = parseFloatMetric(point.value);
          if (rainfallValue != null) {
            allData[point.ts][`${deviceId}_rainfall`] = rainfallValue;
          }
        });

        // Process intensity
        (deviceData?.['intensity'] || []).forEach((point) => {
          if (!allData[point.ts]) {
            allData[point.ts] = { timestamp: point.ts };
          }
          const intensityValue = parseFloatMetric(point.value);
          if (intensityValue != null) {
            allData[point.ts][`${deviceId}_intensity`] = intensityValue;
          }
        });

        // Process tips
        (deviceData?.['tips'] || []).forEach((point) => {
          if (!allData[point.ts]) {
            allData[point.ts] = { timestamp: point.ts };
          }
          const tipsValue = parseFloatMetric(point.value);
          if (tipsValue != null) {
            allData[point.ts][`${deviceId}_tips`] = tipsValue;
          }
        });
      });

      return Object.values(allData).sort((a, b) => a.timestamp - b.timestamp);
    }

    // Single device mode (original)
    if (!data) return [];

    const reducedData = [
      ...(data?.['rainfall'] || []).map((d) => ({ ...d, type: 'rainfall' })),
      ...(data?.['intensity'] || []).map((d) => ({ ...d, type: 'intensity' })),
      ...(data?.['tips'] || []).map((d) => ({ ...d, type: 'tips' })),
    ].reduce((acc, curr) => {
      if (acc.has(curr.ts)) {
        acc.set(curr.ts, {
          rainfall: curr.type === 'rainfall' ? parseFloatMetric(curr.value) : (acc.get(curr.ts)?.rainfall ?? null),
          intensity: curr.type === 'intensity' ? parseFloatMetric(curr.value) : (acc.get(curr.ts)?.intensity ?? null),
          tips: curr.type === 'tips' ? parseFloatMetric(curr.value) : (acc.get(curr.ts)?.tips ?? null),
        });
      } else {
        acc.set(curr.ts, {
          rainfall: curr.type === 'rainfall' ? parseFloatMetric(curr.value) : null,
          intensity: curr.type === 'intensity' ? parseFloatMetric(curr.value) : null,
          tips: curr.type === 'tips' ? parseFloatMetric(curr.value) : null,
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
  }, [data, isMultiDevice, actualMultiDeviceData]);

  // Memoize min/max calculations to prevent recalculation on legend clicks
  const rainfallMinMax = useMemo(() => {
    if (!rainfallIntensityData.length)
      return { minRainfall: 0, maxRainfall: 100, minIntensity: 0, maxIntensity: 10, minTips: 0, maxTips: 100 };

    if (isMultiDevice && actualMultiDeviceData) {
      let minRainfall = Infinity,
        maxRainfall = -Infinity;
      let minIntensity = Infinity,
        maxIntensity = -Infinity;
      let minTips = Infinity,
        maxTips = -Infinity;
      const deviceIds = Object.keys(actualMultiDeviceData);

      rainfallIntensityData.forEach((d) => {
        deviceIds.forEach((id) => {
          const rainfall = d[`${id}_rainfall`];
          const intensity = d[`${id}_intensity`];
          const tips = d[`${id}_tips`];

          if (rainfall != null) {
            if (rainfall < minRainfall) minRainfall = rainfall;
            if (rainfall > maxRainfall) maxRainfall = rainfall;
          }

          if (intensity != null) {
            if (intensity < minIntensity) minIntensity = intensity;
            if (intensity > maxIntensity) maxIntensity = intensity;
          }

          if (tips != null) {
            if (tips < minTips) minTips = tips;
            if (tips > maxTips) maxTips = tips;
          }
        });
      });

      return {
        minRainfall: minRainfall === Infinity ? 0 : minRainfall,
        maxRainfall: maxRainfall === -Infinity ? 100 : maxRainfall,
        minIntensity: minIntensity === Infinity ? 0 : minIntensity,
        maxIntensity: maxIntensity === -Infinity ? 10 : maxIntensity,
        minTips: minTips === Infinity ? 0 : minTips,
        maxTips: maxTips === -Infinity ? 100 : maxTips,
      };
    }

    // Single device mode
    let minRainfall = Infinity,
      maxRainfall = -Infinity;
    let minIntensity = Infinity,
      maxIntensity = -Infinity;
    let minTips = Infinity,
      maxTips = -Infinity;

    rainfallIntensityData.forEach((d) => {
      if (d.rainfall != null) {
        if (d.rainfall < minRainfall) minRainfall = d.rainfall;
        if (d.rainfall > maxRainfall) maxRainfall = d.rainfall;
      }
      if (d.intensity != null) {
        if (d.intensity < minIntensity) minIntensity = d.intensity;
        if (d.intensity > maxIntensity) maxIntensity = d.intensity;
      }
      if (d.tips != null) {
        if (d.tips < minTips) minTips = d.tips;
        if (d.tips > maxTips) maxTips = d.tips;
      }
    });

    return {
      minRainfall: minRainfall === Infinity ? 0 : minRainfall,
      maxRainfall: maxRainfall === -Infinity ? 100 : maxRainfall,
      minIntensity: minIntensity === Infinity ? 0 : minIntensity,
      maxIntensity: maxIntensity === -Infinity ? 10 : maxIntensity,
      minTips: minTips === Infinity ? 0 : minTips,
      maxTips: maxTips === -Infinity ? 100 : maxTips,
    };
  }, [rainfallIntensityData, isMultiDevice, actualMultiDeviceData]);

  return (
    <ChartContainer
      isLoading={isLoading}
      title={`${t('pages.dashboards.rainfall')}, ${t('pages.dashboards.intensity')}`}
    >
      <LineChart data={rainfallIntensityData} margin={{ bottom: 40, top: 5 }} style={{ padding: '0.5rem' }}>
        {/* Multi-device mode: render rainfall, intensity, and tips lines for each device */}
        {isMultiDevice &&
          actualMultiDeviceData &&
          Object.keys(actualMultiDeviceData).map((deviceId, index) => {
            const deviceName = deviceNames?.[deviceId] || `Device ${index + 1}`;
            const color = getDeviceComparisonColor(index);
            const rainfallKey = `${deviceId}_rainfall`;
            const intensityKey = `${deviceId}_intensity`;
            const tipsKey = `${deviceId}_tips`;

            return (
              <React.Fragment key={deviceId}>
                <CartesianGrid yAxisId="rainfallAxis" />
                <CustomYAxis
                  yAxisId="rainfallAxis"
                  label={{ value: `${t('pages.dashboards.rainfall')} (in)` }}
                  minValue={rainfallMinMax.minRainfall}
                  maxValue={rainfallMinMax.maxRainfall}
                  hide={!activeLines.has(rainfallKey) && !activeLines.has(intensityKey) && !activeLines.has(tipsKey)}
                />
                <CustomLine
                  yAxisId="rainfallAxis"
                  dataKey={rainfallKey}
                  stroke={color}
                  name={`${deviceName} - Rainfall`}
                  hide={!activeLines.has(rainfallKey)}
                  isMultiDeviceMode={true}
                />

                <CartesianGrid yAxisId="intensityAxis" />
                <CustomYAxis
                  yAxisId="intensityAxis"
                  orientation="right"
                  label={{ value: `${t('pages.dashboards.intensity')} (in/hr)` }}
                  minValue={rainfallMinMax.minIntensity}
                  maxValue={rainfallMinMax.maxIntensity}
                  hide={!activeLines.has(intensityKey)}
                />
                <CustomLine
                  yAxisId="intensityAxis"
                  dataKey={intensityKey}
                  stroke={color}
                  strokeDasharray="5 5"
                  name={`${deviceName} - Intensity`}
                  hide={!activeLines.has(intensityKey)}
                  isMultiDeviceMode={true}
                />

                <CartesianGrid yAxisId="tipsAxis" />
                <CustomYAxis
                  yAxisId="tipsAxis"
                  orientation="right"
                  label={{ value: t('pages.dashboards.tips') }}
                  minValue={rainfallMinMax.minTips}
                  maxValue={rainfallMinMax.maxTips}
                  hide={!activeLines.has(tipsKey)}
                />
                <CustomLine
                  yAxisId="tipsAxis"
                  dataKey={tipsKey}
                  stroke={color}
                  strokeDasharray="3 3"
                  name={`${deviceName} - Tips`}
                  hide={!activeLines.has(tipsKey)}
                  isMultiDeviceMode={true}
                />
              </React.Fragment>
            );
          })}

        {/* Single device mode: original behavior with all metrics */}
        {!isMultiDevice && (
          <>
            <CartesianGrid yAxisId="rainfallAxis" />
            <CustomYAxis
              yAxisId="rainfallAxis"
              label={{ value: `${t('pages.dashboards.rainfall')} (in)` }}
              minValue={rainfallMinMax.minRainfall}
              maxValue={rainfallMinMax.maxRainfall}
              hide={!activeLines.has('rainfall')}
            />
            <CustomLine
              yAxisId="rainfallAxis"
              dataKey="rainfall"
              stroke={CHART_COLOR_MAP.rainfall}
              hide={!activeLines.has('rainfall')}
              isMultiDeviceMode={false}
            />

            <CartesianGrid yAxisId="tipsAxis" />
            <CustomYAxis
              yAxisId="tipsAxis"
              label={{ value: `${t('pages.dashboards.tips')}` }}
              minValue={rainfallMinMax.minTips}
              maxValue={rainfallMinMax.maxTips}
              hide={!activeLines.has('tips')}
            />
            <CustomLine
              yAxisId="tipsAxis"
              dataKey="tips"
              stroke={CHART_COLOR_MAP.tips}
              hide={!activeLines.has('tips')}
              isMultiDeviceMode={false}
            />

            <CartesianGrid yAxisId="intensityAxis" />
            <CustomYAxis
              yAxisId="intensityAxis"
              label={{ value: `${t('pages.dashboards.intensity')} (in/hr)` }}
              minValue={rainfallMinMax.minIntensity}
              maxValue={rainfallMinMax.maxIntensity}
              orientation="right"
              hide={!activeLines.has('intensity')}
            />
            <CustomLine
              yAxisId="intensityAxis"
              dataKey="intensity"
              stroke={CHART_COLOR_MAP.intensity}
              hide={!activeLines.has('intensity')}
              isMultiDeviceMode={false}
            />
          </>
        )}

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (value == null) return [];

            // Multi-device mode formatting
            if (isMultiDevice && name.includes('_rainfall')) {
              return [`${value.toFixed(2)} inches`, name.replace(/_rainfall$/, '')];
            }

            // Single device mode formatting
            if (name === 'rainfall') return [`${value.toFixed(2)} inches`, t('pages.dashboards.rainfall')];
            if (name === 'intensity') return [`${value.toFixed(2)} in/hr`, t('pages.dashboards.intensity')];
            if (name === 'tips') return [`${value.toFixed(2)}`, t('pages.dashboards.tips')];
            return [value, name];
          }}
        />
        <CollapsibleLegend onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};
