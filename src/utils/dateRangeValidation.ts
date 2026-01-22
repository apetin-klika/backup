/**
 * Date range validation utilities
 */

/**
 * Default maximum allowed date range in days (API limitation for telemetry)
 */
export const MAX_DATE_RANGE_DAYS = 30;

/**
 * Converts days to milliseconds
 */
const daysToMs = (days: number): number => days * 24 * 60 * 60 * 1000;

/**
 * Maximum allowed date range in milliseconds (default for telemetry)
 */
export const MAX_DATE_RANGE_MS = daysToMs(MAX_DATE_RANGE_DAYS);

/**
 * Validates if a date range exceeds the maximum allowed duration
 * @param start - Start date
 * @param end - End date
 * @param maxDays - Maximum allowed days (defaults to MAX_DATE_RANGE_DAYS)
 * @returns true if the range is valid (within max days), false otherwise
 */
export const isDateRangeValid = (start: Date, end: Date, maxDays: number = MAX_DATE_RANGE_DAYS): boolean => {
  const diffMs = end.getTime() - start.getTime();
  return diffMs <= daysToMs(maxDays) && diffMs >= 0;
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
 * @param maxDays - Maximum allowed days (defaults to MAX_DATE_RANGE_DAYS)
 * @returns Adjusted end date (capped at max range if needed)
 */
export const adjustEndDateToMaxRange = (start: Date, end: Date, maxDays: number = MAX_DATE_RANGE_DAYS): Date => {
  if (isDateRangeValid(start, end, maxDays)) {
    return end;
  }
  return new Date(start.getTime() + daysToMs(maxDays));
};

/**
 * Adjusts a start date to be within the maximum allowed range from an end date
 * @param start - Proposed start date
 * @param end - End date
 * @param maxDays - Maximum allowed days (defaults to MAX_DATE_RANGE_DAYS)
 * @returns Adjusted start date (moved forward if needed)
 */
export const adjustStartDateToMaxRange = (start: Date, end: Date, maxDays: number = MAX_DATE_RANGE_DAYS): Date => {
  if (isDateRangeValid(start, end, maxDays)) {
    return start;
  }
  return new Date(end.getTime() - daysToMs(maxDays));
};
