import { YAxis, type YAxisProps } from 'recharts';
import { chartLabelStyle } from '../constants';

const chartYAxisLabelStyle = {
  angle: -90,
  position: 'center',
  dx: -20,
  ...chartLabelStyle,
};

export const CustomYAxis = (props: YAxisProps) => {
  return (
    <YAxis
      tick={{ fontSize: 12 }}
      tickLine={false}
      allowDecimals
      // domain={([dataMin, dataMax]) => {
      //   const min = Math.floor(dataMin - Math.abs(Math.round(dataMin * 0.1)));
      //   const max = Math.ceil(dataMax + Math.abs(Math.round(dataMax * 0.1)));
      //   return [min, max];
      // }}
      domain={['auto', 'auto']}
      {...props}
      label={
        typeof props.label === 'object'
          ? { ...chartYAxisLabelStyle, ...props.label, dx: props.orientation === 'right' ? 20 : -20 }
          : props.label
      }
    />
  );
};
