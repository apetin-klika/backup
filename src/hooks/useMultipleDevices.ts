import { useMemo } from 'react';
import { useGetDevicesQuery } from '../store/api';

/**
 * Hook to fetch multiple devices and create a map of deviceId -> device label
 * This approach uses the getDevices API to fetch all devices at once and then filter/map them
 */
export const useMultipleDevices = (deviceIds: string[]) => {
  // Use getDevices query to fetch all devices with a high limit to get all devices
  // This is more efficient than making multiple individual queries
  const { data: devicesResponse, isLoading, error } = useGetDevicesQuery({
    limit: 100, // Use a high limit to ensure we get all devices
  });

  // Create a map of deviceId -> device label from the fetched devices
  const deviceMap = useMemo(() => {
    const map = new Map<string, string>();
    
    if (devicesResponse?.devices) {
      // Filter devices that match our requested IDs and create the map
      devicesResponse.devices.forEach(device => {
        if (deviceIds.includes(device.id)) {
          // Prefer label over name, use "—" as fallback (never show device ID)
          const label = device.label || device.name || '—';
          map.set(device.id, label);
        }
      });
    }
    
    // For any device IDs that weren't found, use "—" as fallback
    deviceIds.forEach(deviceId => {
      if (!map.has(deviceId)) {
        map.set(deviceId, '—');
      }
    });
    
    return map;
  }, [devicesResponse?.devices, deviceIds]);

  return {
    deviceMap,
    isLoading,
    error,
  };
};