import { CHART_COLORS } from '../../../constants/chartColors';

export const chartLabelStyle = {
  fontWeight: 500,
  fontSize: 16,
  fill: CHART_COLORS.mediumGray,
};

export const chartTickStyle = {
  fontSize: 12,
  fill: CHART_COLORS.darkGray,
};

export const DEFAULT_CHART_TIME_RANGE = '5_hours';

export const getDateRangePresets = (value: string) => {
  const [amount, unit] = value.split('_');
  const parsedAmount = parseInt(amount, 10);
  const parsedUnit = unit as 'seconds' | 'minutes' | 'hours' | 'days';

  const end = new Date();
  const start = new Date();

  switch (parsedUnit) {
    case 'seconds':
      start.setSeconds(end.getSeconds() - parsedAmount);
      break;
    case 'minutes':
      start.setMinutes(end.getMinutes() - parsedAmount);
      break;
    case 'hours':
      start.setHours(end.getHours() - parsedAmount);
      break;
    case 'days':
      start.setDate(end.getDate() - parsedAmount);
      break;
  }

  return { start, end };
};
