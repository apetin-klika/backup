import { useCallback, useState } from 'react';
import type { LegendPayload } from 'recharts';
import type { TimeseriesTelemetry } from '../../../types/telemetry';

interface UseSensorChartProps {
  chartIds: string[];
}

export interface SensorChartProps {
  data?: Record<string, TimeseriesTelemetry[]>;
  isLoading?: boolean;
}

export const useSensorChart = ({ chartIds }: UseSensorChartProps) => {
  const [activeLines, setActiveLines] = useState<Set<string>>(new Set<string>(chartIds));

  const handleLegendClick = useCallback((data: LegendPayload) => {
    const lineId = data?.value;
    if (!lineId) return;

    setActiveLines((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(lineId)) {
        newSet.delete(lineId);
      } else {
        newSet.add(lineId);
      }
      return newSet;
    });
  }, []);

  return { activeLines, handleLegendClick };
};
