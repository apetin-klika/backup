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
}

export const CustomYAxis = (props: CustomYAxisProps) => {
  const { minValue, maxValue, allowDecimals, ticksCount } = props;
  const ticks = useMemo(
    () =>
      minValue != undefined && maxValue != undefined
        ? getNiceTickValues([minValue - 1, maxValue + 1], ticksCount ?? 7, allowDecimals ?? true)
        : undefined,
    [minValue, maxValue, allowDecimals, ticksCount],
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
