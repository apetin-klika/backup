import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { XAxis } from 'recharts';
import { chartLabelStyle, chartTickStyle } from '../constants';
import { useCallback, useMemo } from 'react';
import { useDateRange, type ChartPreset } from '../DateRangeProvider';
import { scaleTime } from 'd3-scale';
import type { RechartsScale } from 'recharts/types/util/ChartUtils';

function getXAxisConfig(dateRange: { start: Date; end: Date }, preset: ChartPreset | '') {
  if (!preset) {
    return getTicksForDateRange(dateRange.start, dateRange.end);
  }

  return getTicksForPreset(preset);
}

function getTicksForPreset(preset: ChartPreset) {
  const [amountStr, unit] = preset.split('_');
  const amount = parseInt(amountStr, 10);
  const now = dayjs();
  const start = now.subtract(amount, unit as dayjs.ManipulateType);

  const timeScale = scaleTime().domain([start.valueOf(), now.valueOf()]);

  const ticks = timeScale.ticks(5).map((d) => d.valueOf());

  return {
    domain: timeScale.domain().map((d) => d.valueOf()),
    scale: timeScale as RechartsScale,
    ticks: ticks,
  };
}

type IntervalOption = {
  ms: number;
  label: string;
  format: string;
};

const INTERVALS: IntervalOption[] = [
  { ms: 10 * 60 * 1000, label: '10min', format: 'HH:mm' },
  { ms: 30 * 60 * 1000, label: '30min', format: 'HH:mm' },
  { ms: 2 * 60 * 60 * 1000, label: '2h', format: 'HH:mm' },
  { ms: 4 * 60 * 60 * 1000, label: '4h', format: 'HH:mm' },
  { ms: 24 * 60 * 60 * 1000, label: '1d', format: 'MMM DD' },
];

function getInterval(start: Date | number, end: Date | number) {
  const startTs = typeof start === 'number' ? start : dayjs(start).valueOf();
  const endTs = typeof end === 'number' ? end : dayjs(end).valueOf();

  let chosenInterval = INTERVALS[0];
  for (const interval of INTERVALS) {
    const tickCount = Math.floor((endTs - startTs) / interval.ms) + 1;

    if (tickCount <= 13) {
      chosenInterval = interval;
      break;
    }
  }

  return chosenInterval;
}

function getTicksForDateRange(start: Date | number, end: Date | number) {
  const startTs = typeof start === 'number' ? start : dayjs(start).valueOf();
  const endTs = typeof end === 'number' ? end : dayjs(end).valueOf();

  const timeScale = scaleTime().domain([startTs, endTs]);

  const ticks = timeScale.ticks(5).map((d) => d.valueOf());

  return {
    domain: timeScale.domain().map((d) => d.valueOf()),
    scale: timeScale as RechartsScale,
    ticks: ticks,
  };
}

export const CommonChartComponents = () => {
  const { t } = useTranslation();
  const { selectedPreset, dateRange } = useDateRange();
  const interval = !selectedPreset ? getInterval(dateRange.start, dateRange.end) : undefined;

  const config = useMemo(() => getXAxisConfig(dateRange, selectedPreset), [dateRange, selectedPreset]);

  const handleTickFormat = useCallback(
    (ts: number) => {
      if (!selectedPreset) {
        return dayjs(ts).format(interval?.format || 'MMM DD HH:mm');
      }
      if (selectedPreset.includes('hours') || selectedPreset.includes('minutes')) {
        return dayjs(ts).format('HH:mm');
      }
      if (selectedPreset.includes('days')) {
        return dayjs(ts).format('MMM DD');
      }

      return dayjs(ts).format('MMM DD HH:mm');
    },
    [interval?.format, selectedPreset],
  );

  return (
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
      tickLine={false}
      {...config}
      tick={chartTickStyle}
      padding={{ left: 20, right: 10 }}
    />
  );
};
