/**
 * Date range validation utilities
 */

/**
 * Maximum allowed date range in days (API limitation)
 */
export const MAX_DATE_RANGE_DAYS = 30;

/**
 * Maximum allowed date range in milliseconds
 */
export const MAX_DATE_RANGE_MS = MAX_DATE_RANGE_DAYS * 24 * 60 * 60 * 1000;

/**
 * Validates if a date range exceeds the maximum allowed duration
 * @param start - Start date
 * @param end - End date
 * @returns true if the range is valid (within max days), false otherwise
 */
export const isDateRangeValid = (start: Date, end: Date): boolean => {
  const diffMs = end.getTime() - start.getTime();
  return diffMs <= MAX_DATE_RANGE_MS && diffMs >= 0;
};

/**
 * Gets the number of days in a date range
 * @param start - Start date
 * @param end - End date
 * @returns Number of days (can be fractional)
 */
export const getDateRangeDays = (start: Date, end: Date): number => {
  const diffMs = end.getTime() - start.getTime();
  return diffMs / (24 * 60 * 60 * 1000);
};

/**
 * Adjusts an end date to be within the maximum allowed range from a start date
 * @param start - Start date
 * @param end - Proposed end date
 * @returns Adjusted end date (capped at max range if needed)
 */
export const adjustEndDateToMaxRange = (start: Date, end: Date): Date => {
  if (isDateRangeValid(start, end)) {
    return end;
  }
  return new Date(start.getTime() + MAX_DATE_RANGE_MS);
};

/**
 * Adjusts a start date to be within the maximum allowed range from an end date
 * @param start - Proposed start date
 * @param end - End date
 * @returns Adjusted start date (moved forward if needed)
 */
export const adjustStartDateToMaxRange = (start: Date, end: Date): Date => {
  if (isDateRangeValid(start, end)) {
    return start;
  }
  return new Date(end.getTime() - MAX_DATE_RANGE_MS);
};
