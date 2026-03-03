import type { TimeseriesTelemetry } from '../../../types/telemetry';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

/**
 * Helper utilities for multi-device chart data transformation
 * Optimized with memoization and efficient data structures
 */

export interface MultiDeviceDataPoint {
  timestamp: number;
  [key: string]: number | null;
}

/**
 * Cache for merged timeseries data to avoid recalculating on every render
 */
const mergeCache = new Map<string, MultiDeviceDataPoint[]>();

/**
 * Generate cache key from parameters
 */
const getCacheKey = (deviceIds: string[], keys: string[], dataSignature: string): string => {
  return `${deviceIds.sort().join(',')}|${keys.sort().join(',')}|${dataSignature}`;
};

/**
 * Generate data signature for cache validation
 */
const getDataSignature = (multiDeviceData: Record<string, Record<string, TimeseriesTelemetry[]>>): string => {
  const lengths = Object.keys(multiDeviceData)
    .sort()
    .map((deviceId) => {
      const deviceData = multiDeviceData[deviceId];
      return Object.keys(deviceData)
        .sort()
        .map((key) => `${key}:${deviceData[key]?.length || 0}`)
        .join(',');
    });
  return lengths.join('|');
};

/**
 * Merge timeseries data from multiple devices into a single dataset
 * Uses caching to avoid recalculating when data hasn't changed
 *
 * @param multiDeviceData - Map of deviceId to timeseries data
 * @param keys - Array of telemetry keys to extract
 * @param transformFn - Optional function to transform individual values
 * @returns Array of merged data points sorted by timestamp
 */
export const mergeMultiDeviceTimeseries = (
  multiDeviceData: Record<string, Record<string, TimeseriesTelemetry[]>>,
  keys: string[],
  transformFn?: (key: string, value: string, deviceId: string) => Record<string, number | null>,
): MultiDeviceDataPoint[] => {
  const deviceIds = Object.keys(multiDeviceData);
  const dataSignature = getDataSignature(multiDeviceData);
  const cacheKey = getCacheKey(deviceIds, keys, dataSignature);

  // Return cached result if available
  const cached = mergeCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  // Use Map for O(1) lookups when merging by timestamp
  const allData = new Map<number, MultiDeviceDataPoint>();

  Object.entries(multiDeviceData).forEach(([deviceId, deviceData]) => {
    keys.forEach((key) => {
      const timeseriesData = deviceData[key];
      if (!timeseriesData) return;

      timeseriesData.forEach((point) => {
        let dataPoint = allData.get(point.ts);
        if (!dataPoint) {
          dataPoint = { timestamp: point.ts };
          allData.set(point.ts, dataPoint);
        }

        if (point.value != null) {
          if (transformFn) {
            const transformed = transformFn(key, point.value, deviceId);
            Object.assign(dataPoint, transformed);
          } else {
            dataPoint[`${deviceId}_${key}`] = parseFloatMetric(point.value);
          }
        }
      });
    });
  });

  // Convert to array and sort (sorting is expensive, so we cache the result)
  const result = Array.from(allData.values()).sort((a, b) => a.timestamp - b.timestamp);

  // Cache the result (limit cache size to prevent memory leaks)
  if (mergeCache.size > 50) {
    // Clear oldest entries when cache gets too large
    const iterator = mergeCache.keys();
    for (let i = 0; i < 10; i++) {
      const key = iterator.next().value;
      if (key) mergeCache.delete(key);
    }
  }
  mergeCache.set(cacheKey, result);

  return result;
};

/**
 * Calculate min/max values across all devices for a given metric
 * Optimized with single pass algorithm
 */
export const getMultiDeviceMinMax = (
  data: MultiDeviceDataPoint[],
  deviceIds: string[],
  metricSuffix: string,
): { min: number; max: number } => {
  let min = Infinity;
  let max = -Infinity;
  let hasValues = false;

  // Single pass algorithm - more efficient than flatMap + filter
  for (const point of data) {
    for (const deviceId of deviceIds) {
      const value = point[`${deviceId}_${metricSuffix}`];
      if (value != null && typeof value === 'number') {
        hasValues = true;
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
  }

  return {
    min: hasValues ? min : 0,
    max: hasValues ? max : 100,
  };
};

/**
 * Clear the merge cache (useful for testing or memory management)
 */
export const clearMergeCache = (): void => {
  mergeCache.clear();
};
