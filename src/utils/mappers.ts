import type { DeviceDropdownItem } from '../store/api/devicesApi';

export const getOriginatorDeviceMap = (allDevices: DeviceDropdownItem[] | undefined, originatorIds: string[]): Map<string, DeviceDropdownItem | null> => {
  const map = new Map<string, DeviceDropdownItem | null>();
  
  if (allDevices) {
    originatorIds.forEach(originatorId => {
      const device = allDevices.find(d => d.id === originatorId);
      if (device) {
        map.set(originatorId, device);
      } else {
        map.set(originatorId, null);
      }
    });
  } else {
    originatorIds.forEach(originatorId => {
      map.set(originatorId, null);
    });
  }
  
  return map;
};
