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

  // Validate that start and now are valid
  if (!start.isValid() || !now.isValid()) {
    console.warn('Invalid preset date range:', { preset, start, now });
    const fallbackNow = dayjs();
    const fallbackStart = fallbackNow.subtract(1, 'hour');
    const timeScale = scaleTime().domain([fallbackStart.valueOf(), fallbackNow.valueOf()]);
    const innerTicks = timeScale.ticks(5).map((d) => d.valueOf());
    return {
      domain: timeScale.domain().map((d) => d.valueOf()),
      scale: timeScale as RechartsScale,
      ticks: [fallbackStart.valueOf(), ...innerTicks, fallbackNow.valueOf()],
    };
  }

  const startTs = start.valueOf();
  const endTs = now.valueOf();
  const timeScale = scaleTime().domain([startTs, endTs]);

  // Get d3 "nice" ticks and add boundary ticks for start/end labels
  const innerTicks = timeScale.ticks(5).map((d) => d.valueOf());
  const ticks = [startTs, ...innerTicks.filter(t => t > startTs && t < endTs), endTs];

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
  { ms: 12 * 60 * 60 * 1000, label: '12h', format: 'MMM DD HH:mm' },
  { ms: 24 * 60 * 60 * 1000, label: '1d', format: 'MMM DD' },
  { ms: 7 * 24 * 60 * 60 * 1000, label: '7d', format: 'MMM DD' },
];

function getInterval(start: Date | number, end: Date | number) {
  const startTs = typeof start === 'number' ? start : dayjs(start).valueOf();
  const endTs = typeof end === 'number' ? end : dayjs(end).valueOf();
  const rangeDuration = endTs - startTs;

  // Iterate from largest to smallest interval to find appropriate format
  let chosenInterval = INTERVALS[INTERVALS.length - 1]; // Default to largest (7d)
  
  for (let i = INTERVALS.length - 1; i >= 0; i--) {
    const interval = INTERVALS[i];
    const tickCount = Math.floor(rangeDuration / interval.ms) + 1;

    // Choose interval that gives reasonable number of ticks (between 4 and 13)
    if (tickCount >= 4 && tickCount <= 13) {
      chosenInterval = interval;
      break;
    }
  }

  return chosenInterval;
}

function getTicksForDateRange(start: Date | number, end: Date | number) {
  const startTs = typeof start === 'number' ? start : dayjs(start).valueOf();
  const endTs = typeof end === 'number' ? end : dayjs(end).valueOf();

  // Validate timestamps
  if (!Number.isFinite(startTs) || !Number.isFinite(endTs) || startTs === 0 || endTs === 0) {
    console.warn('Invalid date range for chart X-axis:', { start, end, startTs, endTs });
    return {
      domain: [Date.now() - 3600000, Date.now()], // Fallback to last hour
      scale: scaleTime().domain([Date.now() - 3600000, Date.now()]) as RechartsScale,
      ticks: [],
    };
  }

  const timeScale = scaleTime().domain([startTs, endTs]);

  // Get d3 "nice" ticks and add boundary ticks for start/end labels
  const innerTicks = timeScale.ticks(5).map((d) => d.valueOf());
  const ticks = [startTs, ...innerTicks.filter(t => t > startTs && t < endTs), endTs];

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
      // Validate timestamp - if invalid or 0, return empty string
      if (!ts || ts === 0 || !Number.isFinite(ts)) {
        return '';
      }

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
      allowDataOverflow={true}
      label={{
        value: t('pages.dashboards.sensorData.time'),
        position: 'insideBottom',
        offset: -20,
        ...chartLabelStyle,
      }}
      tickLine={false}
      {...config}
      tick={chartTickStyle}
      padding={{ left: 20, right: 20 }}
    />
  );
};
