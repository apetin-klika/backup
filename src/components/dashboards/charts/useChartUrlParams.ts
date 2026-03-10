import { useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

interface UseChartUrlParamsProps {
  dateRange: { start: Date; end: Date };
  selectedPreset: string;
  comparisonDeviceIds: string[];
  onDateRangeChange?: (start: Date, end: Date) => void;
  onPresetChange?: (preset: string) => void;
  onComparisonDevicesChange?: (deviceIds: string[]) => void;
}

interface ChartActiveLines {
  [chartId: string]: string[]; // chartId -> array of active line IDs
}

export const useChartUrlParams = ({
  dateRange,
  selectedPreset,
  comparisonDeviceIds,
  onDateRangeChange,
  onPresetChange,
  onComparisonDevicesChange,
}: UseChartUrlParamsProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const isInitialMount = useRef(true);
  const lastSyncedParams = useRef<string>('');

  // Parse URL params on mount to restore state
  useEffect(() => {
    if (!isInitialMount.current) return;
    isInitialMount.current = false;

    const presetParam = searchParams.get('preset');
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');
    const compareParam = searchParams.get('compare');

    // Restore preset (relative date range) if present
    if (presetParam && onPresetChange) {
      onPresetChange(presetParam);
    } else if (startParam && endParam && onDateRangeChange) {
      // Restore absolute date range
      const start = new Date(parseInt(startParam, 10));
      const end = new Date(parseInt(endParam, 10));
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        onDateRangeChange(start, end);
      }
    }

    // Restore comparison devices
    if (compareParam && onComparisonDevicesChange) {
      const deviceIds = compareParam.split(',').filter(Boolean);
      if (deviceIds.length > 0) {
        onComparisonDevicesChange(deviceIds);
      }
    }
  }, []); // Only on mount

  // Sync state to URL params
  useEffect(() => {
    if (isInitialMount.current) return;

    const params = new URLSearchParams(searchParams);

    // Sync date range: use preset param for relative ranges, start/end for absolute
    if (selectedPreset) {
      params.set('preset', selectedPreset);
      params.delete('start');
      params.delete('end');
    } else {
      params.delete('preset');
      params.set('start', dateRange.start.getTime().toString());
      params.set('end', dateRange.end.getTime().toString());
    }

    // Sync comparison devices
    if (comparisonDeviceIds.length > 0) {
      params.set('compare', comparisonDeviceIds.join(','));
    } else {
      params.delete('compare');
    }

    // Get active lines from existing params (preserve them)
    const linesParam = searchParams.get('lines');
    if (linesParam) {
      params.set('lines', linesParam);
    }

    const newParamsString = params.toString();
    if (newParamsString !== lastSyncedParams.current) {
      lastSyncedParams.current = newParamsString;
      setSearchParams(params, { replace: true });
    }
  }, [dateRange, selectedPreset, comparisonDeviceIds, searchParams, setSearchParams]);

  // Parse active lines from URL
  const getActiveLinesFromUrl = useCallback((chartId: string): string[] | undefined => {
    const linesParam = searchParams.get('lines');
    if (!linesParam) return undefined;

    try {
      const allLines: ChartActiveLines = JSON.parse(decodeURIComponent(linesParam));
      return allLines[chartId] || undefined;
    } catch {
      return undefined;
    }
  }, [searchParams]);

  // Update active lines in URL
  const updateActiveLinesInUrl = useCallback((chartId: string, activeLines: string[]) => {
    const params = new URLSearchParams(searchParams);
    const linesParam = params.get('lines');
    
    let allLines: ChartActiveLines = {};
    if (linesParam) {
      try {
        allLines = JSON.parse(decodeURIComponent(linesParam));
      } catch {
        allLines = {};
      }
    }

    allLines[chartId] = activeLines;

    params.set('lines', encodeURIComponent(JSON.stringify(allLines)));
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  return {
    getActiveLinesFromUrl,
    updateActiveLinesInUrl,
  };
};
