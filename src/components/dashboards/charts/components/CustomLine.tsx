import { Line, type LineProps } from 'recharts';

interface CustomLineProps extends LineProps {
  isMultiDeviceMode?: boolean;
}

export const CustomLine = ({ isMultiDeviceMode, ...props }: CustomLineProps) => {
  // Single device mode: always show dots for clear data point visualization
  if (!isMultiDeviceMode) {
    return (
      <Line 
        type="monotone" 
        strokeWidth={2} 
        isAnimationActive={false} 
        dot={{ r: 2 }}
        {...props} 
      />
    );
  }
  
  // Multi-device comparison mode: no dots, thicker lines for clarity
  // With multiple overlapping lines, dots create visual clutter and performance issues
  return (
    <Line 
      type="monotone" 
      strokeWidth={2.5} 
      isAnimationActive={false}
      dot={false}
      strokeOpacity={0.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props} 
    />
  );
};
