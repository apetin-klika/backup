import type { DeviceDropdownItem } from '../store/api/devicesApi';

export const getOriginatorDeviceMap = (allDevices: DeviceDropdownItem[] | undefined, originatorIds: string[]): Map<string, DeviceDropdownItem | null> => {
  const map = new Map<string, DeviceDropdownItem | null>();
  
  if (!allDevices) {
    return map;
  }

  const deviceIndex = new Map(allDevices.map(device => [device.id, device]));

  originatorIds.forEach(id => {
    map.set(id, deviceIndex.get(id) || null);
  });
  
  return map;
};
