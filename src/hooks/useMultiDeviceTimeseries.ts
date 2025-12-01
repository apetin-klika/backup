import { useMemo, useRef } from 'react';
import { useGetTimeseriesForDeviceQuery } from '../store/api/telemetryApi';
import type { TimeseriesTelemetry } from '../types/telemetry';

interface UseMultiDeviceTimeseriesParams {
  deviceIds: string[];
  dateRange: { start: Date; end: Date };
  keys: string[];
}

export interface MultiDeviceTimeseriesData {
  [deviceId: string]: Record<string, TimeseriesTelemetry[]>;
}

// Hook to fetch data for a single device with proper memoization
const useDeviceTimeseries = (deviceId: string, startTs: number, endTs: number, keys: string[], skip: boolean) => {
  return useGetTimeseriesForDeviceQuery(
    {
      deviceId,
      startTs,
      endTs,
      keys,
    },
    { 
      skip,
      // Aggressive caching - data is immutable once fetched
      refetchOnMountOrArgChange: false,
      refetchOnFocus: false,
      refetchOnReconnect: false,
    },
  );
};

export const useMultiDeviceTimeseries = ({ deviceIds, dateRange, keys }: UseMultiDeviceTimeseriesParams) => {
  const startTs = dateRange.start.valueOf();
  const endTs = dateRange.end.valueOf();

  // Memoize device IDs array to prevent unnecessary re-renders
  const stableDeviceIds = useMemo(() => deviceIds, [JSON.stringify(deviceIds)]);
  
  // Memoize timestamps to prevent unnecessary re-renders
  const stableStartTs = useMemo(() => startTs, [startTs]);
  const stableEndTs = useMemo(() => endTs, [endTs]);

  // Call hooks unconditionally for up to a fixed maximum number of devices
  // This ensures hooks are always called in the same order
  const MAX_DEVICES = 10;
  
  const query0 = useDeviceTimeseries(stableDeviceIds[0] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[0]);
  const query1 = useDeviceTimeseries(stableDeviceIds[1] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[1]);
  const query2 = useDeviceTimeseries(stableDeviceIds[2] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[2]);
  const query3 = useDeviceTimeseries(stableDeviceIds[3] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[3]);
  const query4 = useDeviceTimeseries(stableDeviceIds[4] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[4]);
  const query5 = useDeviceTimeseries(stableDeviceIds[5] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[5]);
  const query6 = useDeviceTimeseries(stableDeviceIds[6] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[6]);
  const query7 = useDeviceTimeseries(stableDeviceIds[7] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[7]);
  const query8 = useDeviceTimeseries(stableDeviceIds[8] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[8]);
  const query9 = useDeviceTimeseries(stableDeviceIds[9] || '', stableStartTs, stableEndTs, keys, !stableDeviceIds[9]);

  const queries = [query0, query1, query2, query3, query4, query5, query6, query7, query8, query9];

  // Combine loading and error states
  const isLoading = queries.slice(0, stableDeviceIds.length).some((q) => q.isLoading || q.isFetching);
  const isError = queries.slice(0, stableDeviceIds.length).some((q) => q.isError);

  // Transform data into a map of deviceId -> timeseries data
  // Use deep memoization to prevent unnecessary recalculations
  const prevDataRef = useRef<MultiDeviceTimeseriesData>({});
  const prevDeviceIdsRef = useRef<string>('');
  
  const data: MultiDeviceTimeseriesData = useMemo(() => {
    const currentDeviceIdsKey = stableDeviceIds.join(',');
    const deviceIdsChanged = prevDeviceIdsRef.current !== currentDeviceIdsKey;
    
    const result: MultiDeviceTimeseriesData = {};
    let hasChanges = deviceIdsChanged; // Force update if device list changed

    stableDeviceIds.forEach((deviceId, index) => {
      if (index < MAX_DEVICES && queries[index].data) {
        const queryData = queries[index].data;
        // Only update if data actually changed
        if (prevDataRef.current[deviceId] !== queryData) {
          hasChanges = true;
          result[deviceId] = queryData;
        } else {
          result[deviceId] = prevDataRef.current[deviceId];
        }
      }
    });

    // Only update ref if there were changes
    if (hasChanges) {
      prevDataRef.current = result;
      prevDeviceIdsRef.current = currentDeviceIdsKey;
      return result;
    }
    
    return prevDataRef.current;
  }, [stableDeviceIds, ...queries.map(q => q.data)]);

  return {
    data,
    isLoading,
    isError,
  };
};
