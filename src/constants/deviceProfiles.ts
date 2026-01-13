/**
 * Device type constants used in the Aware system.
 * These constants match the 'type' field stored on Device entities.
 * Device types LWC and HWWS require additional network configuration fields.
 * 
 * @deprecated Use DEVICE_TYPES from src/types/device.ts instead.
 * This file is kept for backward compatibility during migration.
 */

import { 
  DEVICE_TYPES, 
  type DeviceType, 
  type DeviceCategory,
  requiresNetworkConfig as requiresNetworkConfigFromTypes,
  getDeviceCategory as getDeviceCategoryFromTypes,
} from '../types/device';

// Re-export from device types for backward compatibility
export { DEVICE_TYPES, type DeviceType };

/**
 * @deprecated Use DEVICE_TYPES from src/types/device.ts
 */
export const DEVICE_PROFILE_TYPES = DEVICE_TYPES;

/**
 * @deprecated Use DeviceType from src/types/device.ts
 */
export type DeviceProfileType = DeviceType;

/**
 * @deprecated Use DeviceCategory from src/types/device.ts
 */
export type DeviceProfileCategory = DeviceCategory;

/**
 * Determines the device category based on the device type.
 * @param deviceType - The type of the device (LWC, HWWS, AWARE, etc.)
 * @returns The category of the device
 * @deprecated Use getDeviceCategory from src/types/device.ts
 */
export function getDeviceProfileCategory(deviceType: string | undefined | null): DeviceCategory {
  return getDeviceCategoryFromTypes(deviceType);
}

/**
 * Checks if a device type requires additional network configuration fields.
 * Both LWC and HWWS devices require IP address and GPS coordinate configuration.
 * @param deviceType - The type of the device
 * @returns true if additional config fields are required
 * @deprecated Use requiresNetworkConfig from src/types/device.ts
 */
export function requiresNetworkConfig(deviceType: string | undefined | null): boolean {
  return requiresNetworkConfigFromTypes(deviceType);
}

/**
 * Device types that require network configuration.
 * @deprecated Use DEVICE_TYPES.LWC and DEVICE_TYPES.HWWS directly
 */
export const NETWORK_CONFIG_PROFILE_TYPES: readonly string[] = [
  DEVICE_TYPES.LWC,
  DEVICE_TYPES.HWWS,
] as const;
