import { Line, type LineProps } from 'recharts';

export const CustomLine = (props: LineProps) => {
  return <Line type="monotone" xAxisId="timestamp" strokeWidth={3} isAnimationActive={false} {...props} />;
};
