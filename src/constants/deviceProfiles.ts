/**
 * Device profile type codes used in the Aware system.
 * These constants match the 'type' field stored in the database.
 * Device profiles with types LWC or HWWS require additional configuration fields.
 */

/**
 * Device profile type constants - must match the 'type' field in the database.
 */
export const DEVICE_PROFILE_TYPES = {
  /** Default AWARE device profile */
  AWARE: 'AWARE',
  /** ALERT2 device profile */
  ALERT2: 'ALERT2',
  /** Low Water Crossing - Crossing Lights devices */
  LWC: 'LWC',
  /** High Water Warning System - Siren devices */
  HWWS: 'HWWS',
} as const;

export type DeviceProfileType = (typeof DEVICE_PROFILE_TYPES)[keyof typeof DEVICE_PROFILE_TYPES];

/**
 * Device profile categories based on profile type.
 * Used to determine which additional fields to show in forms.
 */
export type DeviceProfileCategory = 'crossing-lights' | 'siren' | 'standard';

/**
 * Determines the device profile category based on the profile type.
 * @param profileType - The type of the device profile (LWC, HWWS, AWARE, etc.)
 * @returns The category of the device profile
 */
export function getDeviceProfileCategory(profileType: string | undefined | null): DeviceProfileCategory {
  if (!profileType) return 'standard';
  
  switch (profileType) {
    case DEVICE_PROFILE_TYPES.LWC:
      return 'crossing-lights';
    case DEVICE_PROFILE_TYPES.HWWS:
      return 'siren';
    default:
      return 'standard';
  }
}

/**
 * Checks if a device profile type requires additional network configuration fields.
 * Both LWC and HWWS profiles require IP address and GPS coordinate configuration.
 * @param profileType - The type of the device profile
 * @returns true if additional config fields are required
 */
export function requiresNetworkConfig(profileType: string | undefined | null): boolean {
  const category = getDeviceProfileCategory(profileType);
  return category === 'crossing-lights' || category === 'siren';
}

/**
 * Device profile types that require network configuration.
 * Used for type guards and validation.
 */
export const NETWORK_CONFIG_PROFILE_TYPES: readonly string[] = [
  DEVICE_PROFILE_TYPES.LWC,
  DEVICE_PROFILE_TYPES.HWWS,
] as const;
