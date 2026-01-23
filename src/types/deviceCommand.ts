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

// Light command params (LWC devices)
export interface LightCommandParams {
  type: 'setRelay' | 'getRelays';
  params: Partial<{
    'USW-Rel1': boolean;
    'USW-Rel2': boolean;
  }>;
}

export interface LightCommandData {
  type: 'setRelay' | 'getRelays';
  params: Partial<{
    'USW-Rel1': boolean;
    'USW-Rel2': boolean;
  }>;
}

// Union type for all command types
export type DeviceCommandType = 'LEGACY' | 'SIREN' | 'LWC' | 'HWWS';

// Union type for all command data formats
export type DeviceCommandData = LegacyCommandData | SirenWrappedCommandData | SirenFlatCommandData | LightCommandData;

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

export function isLightCommand(command: DeviceCommandData): command is LightCommandData {
  return 'type' in command && ('setRelay' === command.type || 'getRelays' === command.type);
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
  if (isLightCommand(command)) {
    return command.type;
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