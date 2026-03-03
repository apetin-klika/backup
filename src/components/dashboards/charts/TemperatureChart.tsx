import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
import { celsiusToFahrenheit } from '../utils';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CollapsibleLegend } from './components/CollapsibleLegend';
import { CHART_COLOR_MAP, getDeviceComparisonColor } from '../../../utils/chartUtils';
import { mergeMultiDeviceTimeseries } from './multiDeviceUtils';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

const TemperatureChartComponent: React.FC<SensorChartProps> = ({
  data,
  isLoading,
  multiDeviceData,
  deviceNames,
  initialActiveLines,
  onActiveLinesChange,
}) => {
  const { t } = useTranslation();

  // Determine if we're showing multi-device comparison
  const isMultiDevice = multiDeviceData && Object.keys(multiDeviceData).length > 1;
  const actualMultiDeviceData = isMultiDevice ? multiDeviceData : undefined;

  // Build chart IDs dynamically based on whether we have multi-device data
  const chartIds = useMemo(() => {
    if (isMultiDevice && actualMultiDeviceData) {
      const ids: string[] = [];
      Object.keys(actualMultiDeviceData).forEach((deviceId) => {
        // In multi-device mode, show both Celsius and Fahrenheit
        ids.push(`${deviceId}_tempC`);
        ids.push(`${deviceId}_tempF`);
      });
      return ids;
    }
    return ['temperatureCelcius', 'temperatureFahrenheit'];
  }, [isMultiDevice, actualMultiDeviceData]);

  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds,
    initialActiveLines,
    onActiveLinesChange,
  });

  const temperatureData = useMemo(() => {
    // Multi-device mode - use optimized merge utility
    if (isMultiDevice && actualMultiDeviceData) {
      return mergeMultiDeviceTimeseries(actualMultiDeviceData, ['h2oTemp'], (_key, value, deviceId) => {
        const tempC = parseFloatMetric(value);
        return {
          [`${deviceId}_tempC`]: tempC,
          [`${deviceId}_tempF`]: tempC != null ? celsiusToFahrenheit(tempC) : null,
        };
      });
    }

    // Single device mode (backward compatibility)
    if (!data || !data['h2oTemp']) return [];

    return data['h2oTemp'].map((d) => {
      const parsedValue = parseFloatMetric(d.value);

      return {
        timestamp: d.ts,
        temperatureCelcius: parsedValue,
        temperatureFahrenheit: parsedValue != null ? celsiusToFahrenheit(parsedValue) : null,
      };
    });
  }, [data, isMultiDevice, actualMultiDeviceData]);

  // Memoize min/max calculations to prevent recalculation on legend clicks
  const tempMinMax = useMemo(() => {
    if (!temperatureData.length) return { min: 0, max: 100, minF: 32, maxF: 212 };

    if (isMultiDevice && actualMultiDeviceData) {
      let minC = Infinity,
        maxC = -Infinity;
      let minF = Infinity,
        maxF = -Infinity;
      const deviceIds = Object.keys(actualMultiDeviceData);

      temperatureData.forEach((d) => {
        deviceIds.forEach((id) => {
          const valC = d[`${id}_tempC`];
          const valF = d[`${id}_tempF`];
          if (valC != null) {
            if (valC < minC) minC = valC;
            if (valC > maxC) maxC = valC;
          }
          if (valF != null) {
            if (valF < minF) minF = valF;
            if (valF > maxF) maxF = valF;
          }
        });
      });

      return {
        min: minC === Infinity ? 0 : minC,
        max: maxC === -Infinity ? 100 : maxC,
        minF: minF === Infinity ? 32 : minF,
        maxF: maxF === -Infinity ? 212 : maxF,
      };
    }

    // Single device mode
    let minC = Infinity,
      maxC = -Infinity,
      minF = Infinity,
      maxF = -Infinity;
    temperatureData.forEach((d) => {
      if (d.temperatureCelcius != null) {
        if (d.temperatureCelcius < minC) minC = d.temperatureCelcius;
        if (d.temperatureCelcius > maxC) maxC = d.temperatureCelcius;
      }
      if (d.temperatureFahrenheit != null) {
        if (d.temperatureFahrenheit < minF) minF = d.temperatureFahrenheit;
        if (d.temperatureFahrenheit > maxF) maxF = d.temperatureFahrenheit;
      }
    });

    return {
      min: minC === Infinity ? 0 : minC,
      max: maxC === -Infinity ? 100 : maxC,
      minF: minF === Infinity ? 32 : minF,
      maxF: maxF === -Infinity ? 212 : maxF,
    };
  }, [temperatureData, isMultiDevice, actualMultiDeviceData]);

  return (
    <ChartContainer isLoading={isLoading} title={t('pages.dashboards.temperature')}>
      <LineChart data={temperatureData} margin={{ bottom: 40 }} style={{ padding: '0.5rem' }}>
        <CartesianGrid
          yAxisId={
            isMultiDevice ? 'celciusAxis' : activeLines.has('temperatureFahrenheit') ? 'fahrenheitAxis' : 'celciusAxis'
          }
        />

        {/* Multi-device mode: render lines for each device */}
        {isMultiDevice &&
          actualMultiDeviceData &&
          Object.keys(actualMultiDeviceData).map((deviceId, index) => {
            const deviceName = deviceNames?.[deviceId] || `Device ${index + 1}`;
            const color = getDeviceComparisonColor(index);
            const tempCKey = `${deviceId}_tempC`;
            const tempFKey = `${deviceId}_tempF`;

            return (
              <React.Fragment key={deviceId}>
                {/* Celsius axis and line */}
                <CustomYAxis
                  yAxisId="celciusAxis"
                  label={{ value: `${t('pages.dashboards.waterTemperature')} (°C)` }}
                  minValue={tempMinMax.min}
                  maxValue={tempMinMax.max}
                  orientation="right"
                  hide={!activeLines.has(tempCKey)}
                />
                <CustomLine
                  yAxisId="celciusAxis"
                  dataKey={tempCKey}
                  stroke={color}
                  name={`${deviceName} - °C`}
                  hide={!activeLines.has(tempCKey)}
                  isMultiDeviceMode={true}
                />

                {/* Fahrenheit axis and line */}
                <CustomYAxis
                  yAxisId="fahrenheitAxis"
                  label={{ value: `${t('pages.dashboards.waterTemperature')} (°F)` }}
                  minValue={tempMinMax.minF}
                  maxValue={tempMinMax.maxF}
                  hide={!activeLines.has(tempFKey)}
                />
                <CustomLine
                  yAxisId="fahrenheitAxis"
                  dataKey={tempFKey}
                  stroke={color}
                  name={`${deviceName} - °F`}
                  hide={!activeLines.has(tempFKey)}
                  isMultiDeviceMode={true}
                />
              </React.Fragment>
            );
          })}

        {/* Single device mode: original behavior */}
        {!isMultiDevice && (
          <>
            <CustomYAxis
              yAxisId="fahrenheitAxis"
              label={{ value: `${t('pages.dashboards.waterTemperature')} (°F)` }}
              minValue={tempMinMax.minF || tempMinMax.min}
              maxValue={tempMinMax.maxF || tempMinMax.max}
              hide={!activeLines.has('temperatureFahrenheit')}
            />
            <CustomLine
              yAxisId="fahrenheitAxis"
              dataKey="temperatureFahrenheit"
              stroke={CHART_COLOR_MAP.temperatureFahrenheit}
              hide={!activeLines.has('temperatureFahrenheit')}
              isMultiDeviceMode={false}
            />

            <CustomYAxis
              yAxisId="celciusAxis"
              label={{ value: `${t('pages.dashboards.waterTemperature')} (°C)` }}
              minValue={tempMinMax.min}
              maxValue={tempMinMax.max}
              ticksCount={5}
              orientation="right"
              hide={!activeLines.has('temperatureCelcius')}
            />
            <CustomLine
              yAxisId="celciusAxis"
              dataKey="temperatureCelcius"
              stroke={CHART_COLOR_MAP.temperatureCelsius}
              hide={!activeLines.has('temperatureCelcius')}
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
            if (isMultiDevice && name.includes('_temp')) {
              const unit = name.includes('_tempC') ? '°C' : '°F';
              return [`${value.toFixed(2)} ${unit}`, name.replace(/_temp[CF]$/, '')];
            }

            // Single device mode formatting
            if (name === 'temperatureFahrenheit')
              return [`${value.toFixed(2)}`, `${t('pages.dashboards.waterTemperature')} (°F)`];
            if (name === 'temperatureCelcius')
              return [`${value.toFixed(2)}`, `${t('pages.dashboards.waterTemperature')} (°C)`];
            return [`${value.toFixed(2)}`, name];
          }}
        />
        <CollapsibleLegend onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const TemperatureChart = React.memo(TemperatureChartComponent, (prevProps, nextProps) => {
  // Custom comparison function for better performance
  return (
    prevProps.isLoading === nextProps.isLoading &&
    prevProps.data === nextProps.data &&
    prevProps.multiDeviceData === nextProps.multiDeviceData &&
    prevProps.deviceNames === nextProps.deviceNames
  );
});
