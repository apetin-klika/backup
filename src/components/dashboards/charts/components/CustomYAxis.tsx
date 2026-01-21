import { getNiceTickValues, YAxis, type YAxisProps } from 'recharts';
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

export const CustomYAxis = (props: CustomYAxisProps) => {
  const { minValue, maxValue, allowDecimals, ticksCount, paddingPercent = 0.02 } = props;
  const ticks = useMemo(
    () => {
      if (minValue == undefined || maxValue == undefined) return undefined;
      
      const range = maxValue - minValue;
      // Use percentage-based padding, with minimum padding of 1 for very small ranges
      const padding = range > 0 ? range * paddingPercent : 1;
      const extendedMin = minValue - padding;
      const extendedMax = maxValue + padding;
      
      return getNiceTickValues([extendedMin, extendedMax], ticksCount ?? 7, allowDecimals ?? true);
    },
    [minValue, maxValue, allowDecimals, ticksCount, paddingPercent],
  );

  return (
    <YAxis
      tick={chartTickStyle}
      tickLine={false}
      allowDecimals
      ticks={ticks}
      {...props}
      label={
        typeof props.label === 'object'
          ? { ...chartYAxisLabelStyle, dx: props.orientation === 'right' ? 20 : -20 , ...props.label}
          : props.label
      }
    />
  );
};
