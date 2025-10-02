import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { XAxis } from 'recharts';
import { chartLabelStyle } from './constants';
import { useChartPreset } from './ChartPresetContext';
import { useCallback } from 'react';

export const CommonChartComponents = () => {
  const { t } = useTranslation();
  const { selectedPreset } = useChartPreset();

  const handleTickFormat = useCallback(
    (ts: number) => {
      if (selectedPreset.includes('hours') || selectedPreset.includes('minutes')) {
        return dayjs(ts).format('HH:mm');
      }
      if (selectedPreset.includes('days')) {
        return dayjs(ts).format('MMM DD');
      }

      return dayjs(ts).format('MMM DD HH:mm');
    },
    [selectedPreset],
  );

  return (
    <>
      <XAxis
        dataKey="timestamp"
        tickFormatter={handleTickFormat}
        type="number"
        label={{
          value: t('pages.dashboards.sensorData.time'),
          position: 'insideBottom',
          offset: -20,
          ...chartLabelStyle,
        }}
        scale="time"
        domain={['auto', 'auto']}
        tickLine={false}
        tick={{ fontSize: 12 }}
        padding={{ left: 40 }}
      />
    </>
  );
};
