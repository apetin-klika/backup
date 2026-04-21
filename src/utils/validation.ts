export const isValidHour = (value: string | undefined): boolean => {
  if (!value || !/^\d{1,2}$/.test(value)) return false;
  const hour = parseInt(value, 10);
  return hour >= 0 && hour <= 23;
};

export const is2Digits = (value: string | undefined): boolean => {
  return value !== undefined && /^\d{2}$/.test(value);
};

export const isFloatString = (value: string | undefined, accuracy: number): boolean => {
  const regex = new RegExp(`^-?\\d+\\.\\d{${accuracy}}$`);
  return value !== undefined && regex.test(value);
}

export const isFloatStringInRange = (
  value: string | undefined,
  range: [number, number]
): boolean => {
  if (value === undefined) return false;
  if (!isFloatString(value, 2)) return false;

  const num = Number(value);
  if (!Number.isFinite(num)) return false;

  const [start, stop] = range;
  const min = Math.min(start, stop);
  const max = Math.max(start, stop);

  return num >= min && num <= max;
};
