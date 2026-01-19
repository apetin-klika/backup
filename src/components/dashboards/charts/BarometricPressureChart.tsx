import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid, Legend } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { SensorChartProps } from './useSensorChart';
import { useSensorChart } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CHART_COLOR_MAP, getDeviceComparisonColor } from '../../../constants/chartColors';
import { mergeMultiDeviceTimeseries } from './multiDeviceUtils';

const BarometricPressureChartComponent: React.FC<SensorChartProps> = ({ 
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
      return Object.keys(actualMultiDeviceData).map(deviceId => `${deviceId}_baro`);
    }
    return ['pressure'];
  }, [isMultiDevice, actualMultiDeviceData]);
  
  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({ 
    chartIds,
    initialActiveLines,
    onActiveLinesChange,
  });

  const pressureData = useMemo(() => {
    // Multi-device mode - use optimized merge utility
    if (isMultiDevice && actualMultiDeviceData) {
      return mergeMultiDeviceTimeseries(
        actualMultiDeviceData,
        ['baro'],
        (key, value, deviceId) => ({
          [`${deviceId}_${key}`]: parseFloat(value),
        })
      );
    }
    
    // Single device mode (original)
    if (!data || !data['baro']) return [];

    return data['baro'].map((d) => ({
      timestamp: d.ts,
      pressure: d.value != null ? parseFloat(d.value) : null,
    }));
  }, [data, isMultiDevice, actualMultiDeviceData]);

  // Memoize min/max calculations to prevent recalculation on legend clicks
  const pressureMinMax = useMemo(() => {
    if (!pressureData.length) return { min: 900, max: 1100 };
    
    if (isMultiDevice && actualMultiDeviceData) {
      let min = Infinity, max = -Infinity;
      const deviceIds = Object.keys(actualMultiDeviceData);
      
      pressureData.forEach((d: any) => {
        deviceIds.forEach(id => {
          const val = d[`${id}_baro`];
          if (val != null) {
            if (val < min) min = val;
            if (val > max) max = val;
          }
        });
      });
      
      return { min: min === Infinity ? 900 : min, max: max === -Infinity ? 1100 : max };
    }
    
    // Single device mode
    let min = Infinity, max = -Infinity;
    pressureData.forEach((d: any) => {
      if (d.pressure != null) {
        if (d.pressure < min) min = d.pressure;
        if (d.pressure > max) max = d.pressure;
      }
    });
    
    return { min: min === Infinity ? 900 : min, max: max === -Infinity ? 1100 : max };
  }, [pressureData, isMultiDevice, actualMultiDeviceData]);

  return (
    <ChartContainer isLoading={isLoading} title={t('pages.dashboards.sensorData.barometricPressure')}>
      <LineChart data={pressureData} margin={{ bottom: 40, right: 40 }} style={{ padding: '0.5rem' }}>
        {/* Multi-device mode: render pressure lines for each device */}
        {isMultiDevice && actualMultiDeviceData && Object.keys(actualMultiDeviceData).map((deviceId, index) => {
          const deviceName = deviceNames?.[deviceId] || `Device ${index + 1}`;
          const color = getDeviceComparisonColor(index);
          const baroKey = `${deviceId}_baro`;
          
          return (
            <React.Fragment key={deviceId}>
              <CartesianGrid />
              <CustomYAxis
                label={{ value: `${t('pages.dashboards.sensorData.barometricPressure')} (mbar)` }}
                allowDecimals={false}
                minValue={pressureMinMax.min}
                maxValue={pressureMinMax.max}
                hide={!activeLines.has(baroKey)}
              />
              <CustomLine 
                dataKey={baroKey} 
                stroke={color} 
                name={`${deviceName} - Pressure`}
                hide={!activeLines.has(baroKey)}
                isMultiDeviceMode={true}
              />
            </React.Fragment>
          );
        })}
        
        {/* Single device mode: original behavior */}
        {!isMultiDevice && (
          <>
            <CartesianGrid />
            <CustomYAxis
              label={{ value: `${t('pages.dashboards.sensorData.barometricPressure')} (mbar)` }}
              allowDecimals={false}
              minValue={pressureMinMax.min}
              maxValue={pressureMinMax.max}
            />
            <CustomLine dataKey="pressure" stroke={CHART_COLOR_MAP.barometricPressure} isMultiDeviceMode={false} />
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
            if (isMultiDevice && name.includes('_baro')) {
              return [`${value} mbar`, name.replace(/_baro$/, '')];
            }
            
            // Single device mode formatting
            return [`${value} mbar`, name];
          }}
        />
        {isMultiDevice && <Legend wrapperStyle={{ bottom: 10 }} onClick={handleLegendClick} formatter={renderColorfulLegendText} />}
      </LineChart>
    </ChartContainer>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const BarometricPressureChart = React.memo(BarometricPressureChartComponent, (prevProps, nextProps) => {
  return (
    prevProps.isLoading === nextProps.isLoading &&
    prevProps.data === nextProps.data &&
    prevProps.multiDeviceData === nextProps.multiDeviceData &&
    prevProps.deviceNames === nextProps.deviceNames
  );
});
