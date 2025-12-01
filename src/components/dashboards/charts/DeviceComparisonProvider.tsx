/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useCallback } from 'react';

interface DeviceComparisonContextValue {
  primaryDeviceId: string;
  comparisonDeviceIds: string[];
  addComparisonDevice: (deviceId: string) => void;
  removeComparisonDevice: (deviceId: string) => void;
  clearComparisonDevices: () => void;
  setComparisonDevices: (deviceIds: string[]) => void;
  maxComparisonDevices: number;
  canAddMoreDevices: boolean;
}

const DeviceComparisonContext = createContext<DeviceComparisonContextValue | undefined>(undefined);

export const useDeviceComparison = () => {
  const ctx = useContext(DeviceComparisonContext);
  if (!ctx) throw new Error('useDeviceComparison must be used within a DeviceComparisonProvider');
  return ctx;
};

interface DeviceComparisonProviderProps {
  children: React.ReactNode;
  primaryDeviceId: string;
  maxComparisonDevices: number;
}

export const DeviceComparisonProvider: React.FC<DeviceComparisonProviderProps> = ({
  children,
  primaryDeviceId,
  maxComparisonDevices,
}) => {
  const [comparisonDeviceIds, setComparisonDeviceIds] = useState<string[]>([]);

  const addComparisonDevice = useCallback(
    (deviceId: string) => {
      // Don't add if it's the primary device
      if (deviceId === primaryDeviceId) return;

      // Don't add if already in comparison list
      if (comparisonDeviceIds.includes(deviceId)) return;

      // Check if we've reached the max
      const maxComparisons = maxComparisonDevices - 1; // -1 for primary device
      if (comparisonDeviceIds.length >= maxComparisons) return;

      setComparisonDeviceIds((prev) => [...prev, deviceId]);
    },
    [primaryDeviceId, comparisonDeviceIds, maxComparisonDevices],
  );

  const removeComparisonDevice = useCallback((deviceId: string) => {
    setComparisonDeviceIds((prev) => prev.filter((id) => id !== deviceId));
  }, []);

  const clearComparisonDevices = useCallback(() => {
    setComparisonDeviceIds([]);
  }, []);

  const setComparisonDevices = useCallback(
    (deviceIds: string[]) => {
      const maxComparisons = maxComparisonDevices - 1;
      const filtered = deviceIds
        .filter((id) => id !== primaryDeviceId)
        .slice(0, maxComparisons);
      setComparisonDeviceIds(filtered);
    },
    [primaryDeviceId, maxComparisonDevices],
  );

  const canAddMoreDevices = comparisonDeviceIds.length < maxComparisonDevices - 1;

  return (
    <DeviceComparisonContext.Provider
      value={{
        primaryDeviceId,
        comparisonDeviceIds,
        addComparisonDevice,
        removeComparisonDevice,
        clearComparisonDevices,
        setComparisonDevices,
        maxComparisonDevices,
        canAddMoreDevices,
      }}
    >
      {children}
    </DeviceComparisonContext.Provider>
  );
};
