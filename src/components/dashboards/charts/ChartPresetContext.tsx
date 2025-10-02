/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState } from 'react';

interface ChartPresetContextValue {
  selectedPreset: string;
}

const ChartPresetContext = createContext<ChartPresetContextValue | undefined>(undefined);

export const useChartPreset = () => {
  const ctx = useContext(ChartPresetContext);
  if (!ctx) throw new Error('useChartPreset must be used within a ChartPresetProvider');
  return ctx;
};

export const ChartPresetProvider: React.FC<{ children: React.ReactNode; selectedPreset: string }> = ({
  children,
  selectedPreset,
}) => {
  const [preset, setPreset] = useState<string>(selectedPreset);

  useEffect(() => {
    setPreset(selectedPreset);
  }, [selectedPreset]);

  return <ChartPresetContext.Provider value={{ selectedPreset: preset }}>{children}</ChartPresetContext.Provider>;
};
