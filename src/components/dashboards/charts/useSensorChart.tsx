import { useCallback, useState } from 'react';
import type { LegendPayload } from 'recharts';
import type { TimeseriesTelemetry } from '../../../types/telemetry';
import { useTranslation } from 'react-i18next';
import { Box } from '@mui/material';

interface UseSensorChartProps {
  chartIds: string[];
}

export interface SensorChartProps {
  data?: Record<string, TimeseriesTelemetry[]>;
  isLoading?: boolean;
}

export const useSensorChart = ({ chartIds }: UseSensorChartProps) => {
  const { t } = useTranslation();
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

  const renderColorfulLegendText = useCallback(
    (value: string, entry: LegendPayload) => {
      const { color } = entry;
      let label = value;
      switch (value) {
        case 'temperatureCelcius':
          label = t('pages.dashboards.sensorData.waterTemp') + ' (°C)';
          break;
        case 'temperatureFahrenheit':
          label = t('pages.dashboards.sensorData.waterTemp') + ' (°F)';
          break;
        case 'batteryVoltage':
          label = t('pages.dashboards.sensorData.batteryVoltage');
          break;
        case 'signalStrength':
          label = t('pages.dashboards.sensorData.signalStrength');
          break;
        case 'depth1':
          label = t('pages.dashboards.sensorData.depth') + ' (in.)';
          break;
        case 'depthMm':
          label = t('pages.dashboards.sensorData.depth') + ' (mm)';
          break;
        case 'msl':
          label = 'MSL (ft.)';
          break;
        case 'anyAlert':
          label = t('pages.dashboards.sensorData.alertIndicator');
          break;
        case 'barometricPressure':
          label = t('pages.dashboards.sensorData.barometricPressure');
          break;
        case 'rainfall':
          label = t('pages.dashboards.rainfall');
          break;
        case 'intensity':
          label = t('pages.dashboards.intensity');
          break;
        case 'tips':
          label = t('pages.dashboards.tips');
          break;
        default:
          break;
      }

      return (
        <Box
          component="span"
          sx={{
            color: entry.inactive ? '#ccc' : color,
            textDecoration: entry.inactive ? 'line-through' : 'none',
            fontSize: { xs: '11px', md: '13px' },
            fontWeight: 500,
          }}
        >
          {label}
        </Box>
      );
    },
    [t],
  );

  return { activeLines, handleLegendClick, renderColorfulLegendText };
};
