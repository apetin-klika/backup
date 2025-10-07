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
  const [dateRange, setDateRange] = useState(() => getDateRangePresets(DEFAULT_CHART_TIME_RANGE));
  const [selectedPreset, setSelectedPreset] = useState<ChartPreset | ''>(DEFAULT_CHART_TIME_RANGE);

  return (
    <DateRangeContext.Provider
      value={{
        dateRange,
        selectedPreset,
        setDateRange,
        setSelectedPreset,
      }}
    >
      {children}
    </DateRangeContext.Provider>
  );
};
