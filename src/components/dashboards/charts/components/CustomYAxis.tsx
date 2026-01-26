import { YAxis, type YAxisProps } from 'recharts';
import { chartLabelStyle, chartTickStyle } from '../constants';
import { useMemo } from 'react';

const chartYAxisLabelStyle = {
  angle: -90,
  position: 'center',
  dx: -30,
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
 * Create a smart tick formatter that adapts based on data range.
 * - If range is small relative to values (low dispersion), show full precision
 * - Otherwise use K/M abbreviations for large values
 */
const createTickFormatter = (
  minValue: number | undefined, 
  maxValue: number | undefined, 
  allowDecimals: boolean
): ((value: number) => string) => {
  // Check if we should use abbreviation or full precision
  const range = (maxValue ?? 0) - (minValue ?? 0);
  const absMax = Math.max(Math.abs(minValue ?? 0), Math.abs(maxValue ?? 0));
  
  // If range is less than 0.1% of max value, don't abbreviate - precision matters
  const useFullPrecision = absMax > 0 && (range / absMax) < 0.001;
  
  return (value: number): string => {
    const absValue = Math.abs(value);
    
    // For low dispersion data, show actual values
    if (useFullPrecision) {
      if (allowDecimals && !Number.isInteger(value)) {
        return value.toFixed(1);
      }
      return value.toString();
    }
    
    // For very large numbers, use K/M suffix
    if (absValue >= 1000000) {
      // Check if we need more precision for M values
      const mValue = value / 1000000;
      const mRange = range / 1000000;
      if (mRange < 0.1) {
        return `${mValue.toFixed(2)}M`;
      }
      return `${mValue.toFixed(1)}M`;
    }
    
    if (absValue >= 10000) {
      // Check if we need more precision for K values
      const kValue = value / 1000;
      const kRange = range / 1000;
      if (kRange < 0.1) {
        return `${kValue.toFixed(2)}K`;
      }
      return `${kValue.toFixed(1)}K`;
    }
    
    // For numbers with decimals, limit precision
    if (allowDecimals && !Number.isInteger(value)) {
      return value.toFixed(1);
    }
    
    return value.toString();
  };
};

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
  
  // Generate ticks using Set to ensure uniqueness
  const tickSet = new Set<number>();
  for (let tick = niceMin; tick <= niceMax + niceStep * 0.001; tick += niceStep) {
    // Round to avoid floating point issues
    const roundedTick = allowDecimals 
      ? Math.round(tick * 1e10) / 1e10 
      : Math.round(tick);
    tickSet.add(roundedTick);
  }
  
  return Array.from(tickSet);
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
    
    // Domain must encompass both the ticks AND the actual data with padding
    // This ensures data points are never rendered outside the visible area
    const tickMin = calculatedTicks.length >= 1 ? calculatedTicks[0] : extendedMin;
    const tickMax = calculatedTicks.length >= 1 ? calculatedTicks[calculatedTicks.length - 1] : extendedMax;
    const calculatedDomain: [number, number] = [
      Math.min(tickMin, extendedMin),
      Math.max(tickMax, extendedMax),
    ];
    
    return { ticks: calculatedTicks, domain: calculatedDomain };
  }, [minValue, maxValue, allowDecimals, ticksCount, paddingPercent]);

  // Memoize tick formatter - uses min/max context for smart formatting
  const tickFormatter = useMemo(
    () => createTickFormatter(minValue, maxValue, allowDecimals ?? true),
    [minValue, maxValue, allowDecimals]
  );

  return (
    <YAxis
      width={75}
      tick={chartTickStyle}
      tickLine={false}
      tickFormatter={tickFormatter}
      allowDecimals
      ticks={ticks}
      domain={domain}
      {...props}
      label={
        typeof props.label === 'object'
          ? { ...chartYAxisLabelStyle, dx: props.orientation === 'right' ? 30 : -30 , ...props.label}
          : props.label
      }
    />
  );
};
