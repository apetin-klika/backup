export const parseFloatMetric = (value?: string | null): number | null => {
  if (value == null || value.trim() === '') {
    return null;
  }

  const parsedValue = parseFloat(value);

  if (isNaN(parsedValue)) {
    return null;
  }

  return parsedValue;
};
