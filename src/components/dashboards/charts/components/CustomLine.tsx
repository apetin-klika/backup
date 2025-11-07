import { Line, type LineProps } from 'recharts';

export const CustomLine = (props: LineProps) => {
  return <Line type="monotone" strokeWidth={2} isAnimationActive={false} dot={{ r: 2 }} {...props} />;
};
