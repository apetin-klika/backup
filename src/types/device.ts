export interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

export interface DeviceAlarmSettings {
  enabled: boolean;
  usersList: string[];
}

export interface DeviceImageSchedule {
  enabled: boolean;
  schedule: Record<string, string[]>;
}

/**
 * Device type constants - determines the structure of the data field
 */
export const DEVICE_TYPES = {
  AWARE: 'AWARE',
  ALERT2: 'ALERT2',
  LWC: 'LWC',
  HWWS: 'HWWS',
} as const;

export type DeviceType = (typeof DEVICE_TYPES)[keyof typeof DEVICE_TYPES];

/**
 * Base network configuration shared between LWC and HWWS devices
 * Note: GPS coordinates (lat, lon) are stored via telemetry API, not in device.data
 * Failover host/port are optional - only required if redundancy is needed
 */
export interface NetworkConfig {
  primaryHost: string;
  primaryPort: number;
  failoverHost?: string;
  failoverPort?: number;
}

/**
 * LWC (Low Water Crossing) device data - Crossing Lights
 */
export interface LWCDeviceConfiguration extends NetworkConfig {
  /**
   * Whether the light is in Sensor Triggered mode. TODO: Bad name, need to change later.
   */
  lightsEnabled: boolean;
}

/**
 * HWWS (High Water Warning System) device data - Siren
 */
export interface HWWSDeviceConfiguration extends NetworkConfig {
  /**
   * Whether the siren is in Sensor Triggered mode. TODO: Bad name, need to change later.
   */
  sirenEnabled: boolean;
}

/**
 * AWARE device data - standard device with image schedule
 */
export interface AWAREDeviceConfiguration {
  imageSchedule?: {
    enabled: boolean;
  };
}

/**
 * ALERT2 device data - sensor mapping configuration
 */
export interface ALERT2DeviceConfiguration {
  sensorMappings?: Record<string, string>;
}

/**
 * Union type for all device data configurations
 */
export type DeviceConfiguration =
  | LWCDeviceConfiguration
  | HWWSDeviceConfiguration
  | AWAREDeviceConfiguration
  | ALERT2DeviceConfiguration
  | null;

/**
 * Type guard to check if device data is LWC type
 */
export function isLWCDeviceConfiguration(
  data: DeviceConfiguration,
  type: string | null,
): data is LWCDeviceConfiguration {
  return type === DEVICE_TYPES.LWC && data !== null && 'lightsEnabled' in data;
}

/**
 * Type guard to check if device data is HWWS type
 */
export function isHWWSDeviceConfiguration(
  data: DeviceConfiguration,
  type: string | null,
): data is HWWSDeviceConfiguration {
  return type === DEVICE_TYPES.HWWS && data !== null && 'sirenEnabled' in data;
}

/**
 * Check if device type requires network configuration
 */
export function requiresNetworkConfig(type: string | null | undefined): boolean {
  return type === DEVICE_TYPES.LWC || type === DEVICE_TYPES.HWWS;
}

/**
 * Get device category based on type
 */
export type DeviceCategory = 'crossing-lights' | 'siren' | 'standard';

export function getDeviceCategory(type: string | null | undefined): DeviceCategory {
  if (!type) return 'standard';
  switch (type) {
    case DEVICE_TYPES.LWC:
      return 'crossing-lights';
    case DEVICE_TYPES.HWWS:
      return 'siren';
    default:
      return 'standard';
  }
}

export interface Device {
  additionalInfo: string | null;
  alarmSettings: DeviceAlarmSettings | null;
  createdTime: Timestamp;
  customerId: string | null;
  deviceProfileId: string;
  id: string;
  imageSchedule: DeviceImageSchedule | null;
  label: string | null;
  name: string;
  public: boolean;
  searchText: string | null;
  tenantId: string;
  type: string | null; // Device type: AWARE, ALERT2, LWC, HWWS
  updatedTime: Timestamp;
  data: DeviceConfiguration; // Type-specific configuration data
}

export interface DeviceProfile {
  id: string;
  name: string;
  description: string | null;
}

// Legacy type aliases for backward compatibility with siren/lights dashboard components
// These will be removed once all dashboard components are migrated to use the new data structure
/** @deprecated Use HWWSDeviceData instead */
export type SirenConfig = {
  enabled: boolean;
  primary: { host: string; port: number };
  failover?: { host: string; port: number };
  coordinates?: { latitude: string; longitude: string };
};

/** @deprecated Use LWCDeviceData instead */
export type LightsConfig = {
  enabled: boolean;
  primary: { host: string; port: number };
  failover?: { host: string; port: number };
  coordinates?: { latitude: string; longitude: string };
};

/**
 * Device relation types for trigger associations
 */
export const RELATION_TYPES = {
  TRIGGERS: 'TRIGGERS',
  TRIGGERED_BY: 'TRIGGERED_BY',
} as const;

export type RelationType = (typeof RELATION_TYPES)[keyof typeof RELATION_TYPES];

/**
 * Device relation - represents a relationship between devices
 */
export interface DeviceRelation {
  id: string;
  name: string;
  type: string | null;
  relationType: RelationType;
}

/**
 * Request payload for saving device relations
 */
export interface SaveDeviceRelationRequest {
  id: string;
  relationType: RelationType;
}

/**
 * Check if device type can have triggers (Siren or Crossing Light)
 */
export function canHaveTriggers(type: string | null | undefined): boolean {
  return type === DEVICE_TYPES.HWWS || type === DEVICE_TYPES.LWC;
}

/**
 * Check if device type can be a trigger source (only AWARE devices)
 */
export function canBeTrigger(type: string | null | undefined): boolean {
  return type === DEVICE_TYPES.AWARE;
}

/**
 * Check if device type can manage relations (both sensors and indicators)
 */
export function canManageRelations(type: string | null | undefined): boolean {
  return canBeTrigger(type) || canHaveTriggers(type);
}

/**
 * Maximum number of trigger devices that can be associated
 */
export const MAX_TRIGGER_DEVICES = 10;
