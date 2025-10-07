import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { XAxis } from 'recharts';
import { chartLabelStyle } from '../constants';
import { useCallback } from 'react';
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
  // New implementation for better tick distribution
  const [amountStr, unit] = preset.split('_');
  const amount = parseInt(amountStr, 10);
  const now = dayjs();
  const start = now.subtract(amount, unit as dayjs.ManipulateType);
  const timeScale = scaleTime().domain([start, now]).nice(5);

  const ticks = timeScale.ticks(5).map((d) => d.getTime());

  return {
    domain: timeScale.domain().map((d) => d.getTime()),
    scale: timeScale as RechartsScale,
    ticks: ticks,
  };

  // Example presets: "2_hours", "7_days", "30_minutes"
  // const [amountStr, unit] = preset.split('_');
  // const amount = parseInt(amountStr, 10);
  // const now = dayjs().endOf('hour').add(1, 'minute'); // round to next hour

  // const start = now.subtract(amount, unit as dayjs.ManipulateType);

  // let intervalMs = 60 * 60 * 1000; // default 1 hour

  // if (unit.startsWith('minute') || preset === '2_hours' || preset === '1_hours') intervalMs = 10 * 60 * 1000; // 10 min
  // else if (preset === '5_hours') intervalMs = 30 * 60 * 1000; // 30 min
  // else if (unit.startsWith('hour')) intervalMs = 2 * 60 * 60 * 1000; // 2 hour
  // else if (unit.startsWith('day')) intervalMs = 24 * 60 * 60 * 1000; // 1 day

  // const ticks: number[] = [];
  // let current = start.startOf(unit as dayjs.OpUnitType);

  // while (current.isBefore(now)) {
  //   ticks.push(current.valueOf());
  //   current = current.add(intervalMs, 'millisecond');
  // }
  // ticks.push(now.valueOf());

  // return ticks;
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
  // const chosenInterval = getInterval(startTs, endTs);

  // // Generate ticks
  // const ticks: number[] = [];
  // let current = Math.ceil(startTs / chosenInterval.ms) * chosenInterval.ms;
  // while (current < endTs) {
  //   ticks.push(current);
  //   current += chosenInterval.ms;
  // }
  // ticks.push(endTs);

  const timeScale = scaleTime()
    .domain([dayjs(startTs), dayjs(endTs)])
    .nice(5);

  const ticks = timeScale.ticks(5).map((d) => d.getTime());

  return {
    domain: timeScale.domain().map((d) => d.getTime()),
    scale: timeScale as RechartsScale,
    ticks: ticks,
  };
}

export const CommonChartComponents = () => {
  const { t } = useTranslation();
  const { selectedPreset, dateRange } = useDateRange();
  const interval = !selectedPreset ? getInterval(dateRange.start, dateRange.end) : undefined;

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
      xAxisId="timestamp"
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
      allowDuplicatedCategory={false}
      {...getXAxisConfig(dateRange, selectedPreset)}
      tick={{ fontSize: 12 }}
      padding={{ left: 20 }}
    />
  );
};
