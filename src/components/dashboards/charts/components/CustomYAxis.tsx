import { YAxis, type YAxisProps } from 'recharts';
import { chartLabelStyle, chartTickStyle } from '../constants';
import { useMemo } from 'react';

const chartYAxisLabelStyle = {
  angle: -90,
  position: 'center',
  dx: -20,
  ...chartLabelStyle,
};

interface CustomYAxisProps extends YAxisProps {
  minValue?: number;
  maxValue?: number;
  ticksCount?: number;
  /** Padding as fraction of data range (default 0.05 = 5%) */
  paddingPercent?: number;
}

/**
 * Calculate nice tick values that fit tightly around the data range.
 * Uses a "nice step" algorithm but constrains boundaries to be close to data.
 */
const calculateTightTicks = (
  min: number, 
  max: number, 
  tickCount: number, 
  allowDecimals: boolean
): number[] => {
  const range = max - min;
  if (range === 0) return [min];
  
  // Calculate raw step
  const rawStep = range / (tickCount - 1);
  
  // Find a "nice" step (1, 2, 5, 10, 20, 50, etc.)
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  
  let niceStep: number;
  if (normalized <= 1) niceStep = magnitude;
  else if (normalized <= 2) niceStep = 2 * magnitude;
  else if (normalized <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;
  
  // Round min down and max up to nice step boundaries, but stay close to data
  const niceMin = Math.floor(min / niceStep) * niceStep;
  const niceMax = Math.ceil(max / niceStep) * niceStep;
  
  // Generate ticks
  const ticks: number[] = [];
  for (let tick = niceMin; tick <= niceMax + niceStep * 0.001; tick += niceStep) {
    // Round to avoid floating point issues
    const roundedTick = allowDecimals 
      ? Math.round(tick * 1e10) / 1e10 
      : Math.round(tick);
    ticks.push(roundedTick);
  }
  
  return ticks;
};

export const CustomYAxis = (props: CustomYAxisProps) => {
  const { minValue, maxValue, allowDecimals, ticksCount, paddingPercent = 0.05 } = props;
  
  const { ticks, domain } = useMemo(() => {
    if (minValue == undefined || maxValue == undefined) {
      return { ticks: undefined, domain: undefined };
    }
    
    const range = maxValue - minValue;
    // Add small padding as percentage of data range
    const padding = range > 0 ? range * paddingPercent : 1;
    const extendedMin = minValue - padding;
    const extendedMax = maxValue + padding;
    
    const calculatedTicks = calculateTightTicks(
      extendedMin, 
      extendedMax, 
      ticksCount ?? 6, 
      allowDecimals ?? true
    );
    
    // Use first and last tick as domain boundaries
    const calculatedDomain: [number, number] = calculatedTicks.length >= 2 
      ? [calculatedTicks[0], calculatedTicks[calculatedTicks.length - 1]]
      : [extendedMin, extendedMax];
    
    return { ticks: calculatedTicks, domain: calculatedDomain };
  }, [minValue, maxValue, allowDecimals, ticksCount, paddingPercent]);

  return (
    <YAxis
      tick={chartTickStyle}
      tickLine={false}
      allowDecimals
      ticks={ticks}
      domain={domain}
      {...props}
      label={
        typeof props.label === 'object'
          ? { ...chartYAxisLabelStyle, dx: props.orientation === 'right' ? 20 : -20 , ...props.label}
          : props.label
      }
    />
  );
};
