// Legacy command params (AWARE devices)
export interface LegacyCommandParams {
  node: string[];
  issuer: string[];
  command: string[];
  deviceType: string[];
  cmdSendDate: number;
  destinationImei: string[];
}

export interface LegacyCommandData {
  method: string;
  params: LegacyCommandParams;
  timeout: number;
}

// Siren command params (HWWS devices) - wrapped format
export interface SirenWrappedCommandParams {
  node: string[];
  issuer: string[];
  command: Array<{
    payload: string;
    originator: string;
    sirenPrimaryHost: string;
    sirenPrimaryPort: number;
    sirenFailoverHost: string;
    sirenFailoverPort: number;
  }>;
  deviceName: string;
  deviceType: string;
  cmdSendDate: number;
}

export interface SirenWrappedCommandData {
  method: string;
  params: SirenWrappedCommandParams;
  timeout: number;
}

// Siren command - flat format (direct payload)
export interface SirenFlatCommandData {
  payload: string;
  deviceName: string;
  deviceType: string;
  originator: string;
  sirenEnabled: boolean;
  sirenPrimaryHost: string;
  sirenPrimaryPort: number;
  sirenFailoverHost: string;
  sirenFailoverPort: number;
}

// Light command - flat format (LWC devices)
export interface LightFlatCommandData {
  command: {
    type: 'setRelay' | 'getRelays';
    params: Record<string, boolean>; // Dynamic relay keys like M2E3-Rel1, USW-Rel1, etc.
  };
  deviceName: string;
  deviceType: string;
  originator: string;
  lightsEnabled: boolean;
  lightsPrimaryHost: string;
  lightsPrimaryPort: number;
  lightsFailoverHost: string;
  lightsFailoverPort: number;
}

// Union type for all command types
export type DeviceCommandType = 'LEGACY' | 'SIREN' | 'LWC' | 'HWWS';

// Union type for all command data formats
export type DeviceCommandData =
  | LegacyCommandData
  | SirenWrappedCommandData
  | SirenFlatCommandData
  | LightFlatCommandData;

export interface DeviceCommand {
  id: string;
  customerId: string;
  deviceId: string;
  tenantId: string;
  createdTime: string;
  updatedTime: string;
  type: DeviceCommandType;
  command: DeviceCommandData;
  issuer: string | null;
}

// Type guards for command data
export function isLegacyCommand(command: DeviceCommandData): command is LegacyCommandData {
  return 'method' in command && command.method === 'AWARECommands' && 'params' in command;
}

export function isSirenWrappedCommand(command: DeviceCommandData): command is SirenWrappedCommandData {
  return 'method' in command && command.method === 'SirenCommands' && 'params' in command;
}

export function isSirenFlatCommand(command: DeviceCommandData): command is SirenFlatCommandData {
  return 'payload' in command && 'sirenEnabled' in command;
}

export function isLightFlatCommand(command: DeviceCommandData): command is LightFlatCommandData {
  return (
    'command' in command &&
    typeof command.command === 'object' &&
    command.command !== null &&
    'type' in command.command &&
    'lightsEnabled' in command
  );
}

// Helper to format relay state for display (handles any relay key pattern)
function formatRelayParams(params: Record<string, boolean>): string {
  const entries = Object.entries(params);
  if (entries.length === 0) return '';
  return entries.map(([key, value]) => `${key}=${value ? 'ON' : 'OFF'}`).join(', ');
}

// Helper to extract display command string
export function getCommandDisplayString(command: DeviceCommandData): string {
  if (isLegacyCommand(command)) {
    return command.params.command.join(', ');
  }
  if (isSirenWrappedCommand(command)) {
    return command.params.command.map((c) => c.payload).join(', ');
  }
  if (isSirenFlatCommand(command)) {
    return command.payload;
  }
  if (isLightFlatCommand(command)) {
    const { type, params } = command.command;
    const relayInfo = formatRelayParams(params as Record<string, boolean>);
    return relayInfo ? `${type}: ${relayInfo}` : type;
  }
  return JSON.stringify(command);
}

// Helper to extract issuer from command data
export function getCommandIssuer(deviceCommand: DeviceCommand): string | null {
  if (deviceCommand.issuer) {
    return deviceCommand.issuer;
  }
  const command = deviceCommand.command;
  if (isLegacyCommand(command)) {
    return command.params.issuer?.[0] || null;
  }
  if (isSirenWrappedCommand(command)) {
    return command.params.issuer?.[0] || null;
  }
  if (isSirenFlatCommand(command)) {
    return command.originator || null;
  }
  if (isLightFlatCommand(command)) {
    return command.originator || null;
  }
  return null;
}

export interface DeviceCommandsResponse {
  data: DeviceCommand[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

export interface GetDeviceCommandsParams {
  deviceId: string;
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}