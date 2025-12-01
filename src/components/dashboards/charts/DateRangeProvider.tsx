/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState } from 'react';
import { DEFAULT_CHART_TIME_RANGE, getDateRangePresets } from './constants';

export type ChartPreset =
  | '10_minutes'
  | '30_minutes'
  | '1_hours'
  | '2_hours'
  | '5_hours'
  | '10_hours'
  | '12_hours'
  | '24_hours'
  | '7_days'
  | '30_days';

interface DateRangeContextValue {
  dateRange: { start: Date; end: Date };
  selectedPreset: ChartPreset | '';
  setDateRange: (range: { start: Date; end: Date }) => void;
  setSelectedPreset: (preset: ChartPreset | '') => void;
}

const DateRangeContext = createContext<DateRangeContextValue | undefined>(undefined);

export const useDateRange = () => {
  const ctx = useContext(DateRangeContext);
  if (!ctx) throw new Error('useDateRange must be used within a DateRangeProvider');
  return ctx;
};

export const DateRangeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dateRange, setDateRange] = useState(() => {
    try {
      const range = getDateRangePresets(DEFAULT_CHART_TIME_RANGE);
      // Validate that dates are valid
      if (!range.start || !range.end || !(range.start instanceof Date) || !(range.end instanceof Date) || 
          isNaN(range.start.getTime()) || isNaN(range.end.getTime())) {
        console.warn('Invalid date range preset, using fallback');
        return { start: new Date(Date.now() - 5 * 60 * 60 * 1000), end: new Date() };
      }
      return range;
    } catch (error) {
      console.error('Error initializing date range:', error);
      return { start: new Date(Date.now() - 5 * 60 * 60 * 1000), end: new Date() };
    }
  });
  const [selectedPreset, setSelectedPreset] = useState<ChartPreset | ''>(DEFAULT_CHART_TIME_RANGE);

  const safeSetDateRange = (range: { start: Date; end: Date }) => {
    // Validate dates before setting
    if (!range.start || !range.end || !(range.start instanceof Date) || !(range.end instanceof Date) ||
        isNaN(range.start.getTime()) || isNaN(range.end.getTime())) {
      console.warn('[DateRangeProvider] Attempted to set invalid date range, ignoring');
      return;
    }
    setDateRange(range);
  };

  return (
    <DateRangeContext.Provider
      value={{
        dateRange,
        selectedPreset,
        setDateRange: safeSetDateRange,
        setSelectedPreset,
      }}
    >
      {children}
    </DateRangeContext.Provider>
  );
};
