import { Line, type LineProps } from 'recharts';

export const CustomLine = (props: LineProps) => {
  return <Line type="monotone" strokeWidth={3} isAnimationActive={false} {...props} />;
};
