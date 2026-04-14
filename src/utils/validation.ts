export const isValidHour = (value: string | undefined): boolean => {
  if (!value || !/^\d{1,2}$/.test(value)) return false;
  const hour = parseInt(value, 10);
  return hour >= 0 && hour <= 23;
};

export const is2Digits = (value: string | undefined): boolean => {
  return value !== undefined && /^\d{2}$/.test(value);
};
