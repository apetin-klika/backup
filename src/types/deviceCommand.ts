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

// Translates a single legacy command code (e.g. "M:2") to a human-readable string.
// Falls back to the raw code when the prefix is unrecognised.
export function getHumanReadableCommand(
  command: string,
  t: (key: string, options?: Record<string, string>) => string,
): string {
  const [cmd, ...values] = command.split(':');
  const prefix = 'pages.dashboards.commandForm.commandDescriptions';

  switch (cmd) {
    case 'M': {
      const modeMap: Record<string, string> = {
        '0': t(`${prefix}.reportingModeAuto`),
        '1': t(`${prefix}.reportingModeFast`),
        '2': t(`${prefix}.reportingModeSlow`),
      };
      return t(`${prefix}.reportingMode`, { value: modeMap[values[0]] || values[0] });
    }
    case 'I':
      return t(`${prefix}.requestImage`);
    case 'S': {
      const periodValue = values[0] === '4' ? '30' : values[0] === '5' ? '60' : values[0];
      return t(`${prefix}.samplingPeriod`, { value: periodValue });
    }
    case 'F':
      if (values[0] === '255') return t(`${prefix}.flashFloodThresholdDisabled`);
      return t(`${prefix}.flashFloodThreshold`, { value: values[0] });
    case 'DR':
      if (values[0] === '255') return t(`${prefix}.dropRateThresholdDisabled`);
      return t(`${prefix}.dropRateThreshold`, { value: values[0] });
    case 'IM':
      if (values[0] === '255' && values[1] === '255') return t(`${prefix}.imageHoldoffDisabled`);
      return t(`${prefix}.imageHoldoff`, { start: values[0], end: values[1] });
    case 'DD':
      if (values[0] === '255') return t(`${prefix}.depthHoldoffDisabled`);
      return t(`${prefix}.depthHoldoff`, { value: values[0] });
    case 'D1':
      if (values[0] === '255') return t(`${prefix}.depth1LevelDisabled`);
      return t(`${prefix}.depth1Level`, { value: values[0] });
    case 'D2':
      if (values[0] === '255') return t(`${prefix}.depth2LevelDisabled`);
      return t(`${prefix}.depth2Level`, { value: values[0] });
    case 'D3':
      if (values[0] === '255') return t(`${prefix}.depth3LevelDisabled`);
      return t(`${prefix}.depth3Level`, { value: values[0] });
    case 'IP':
      return t(`${prefix}.ipAddress`, { address: values[0], port: values[1] });
    case 'O': {
      const typeMap: Record<string, string> = {
        '0': t(`${prefix}.calibrationTypeLps`),
        '1': t(`${prefix}.calibrationTypeWlr`),
      };
      if (values[1] === '65535') return t(`${prefix}.resetCalibration`, { type: typeMap[values[0]] || values[0] });
      return t(`${prefix}.calibration`, { type: typeMap[values[0]] || values[0], value: values[1] });
    }
    case 'R':
      return t(`${prefix}.rebootUnit`);
    case 'G':
      return t(`${prefix}.gpsResync`);
    case 'DDI': {
      const v = values[0] === '1' ? t(`${prefix}.enabledValue`) : t(`${prefix}.disabledValue`);
      return t(`${prefix}.depthDetectionImaging`, { value: v });
    }
    case 'FFI': {
      const v = values[0] === '1' ? t(`${prefix}.enabledValue`) : t(`${prefix}.disabledValue`);
      return t(`${prefix}.flashFloodImaging`, { value: v });
    }
    case 'DRI': {
      const v = values[0] === '1' ? t(`${prefix}.enabledValue`) : t(`${prefix}.disabledValue`);
      return t(`${prefix}.dropRateImaging`, { value: v });
    }
    case 'HRI': {
      const v = values[0] === '1' ? t(`${prefix}.enabledValue`) : t(`${prefix}.disabledValue`);
      return t(`${prefix}.highResolutionImaging`, { value: v });
    }
    case 'SW': {
      const v = values[0] === '1' ? t(`${prefix}.enabledValue`) : t(`${prefix}.disabledValue`);
      return t(`${prefix}.saltwaterAdjustment`, { value: v });
    }
    default:
      return command;
  }
}

// Returns a human-readable version of the full command data as an array of strings.
// For legacy commands each code is translated; other types fall back to the raw display string.
export function getHumanReadableCommandString(
  command: DeviceCommandData,
  t: (key: string, options?: Record<string, string>) => string,
): string[] {
  if (isLegacyCommand(command)) {
    return command.params.command.map((c) => getHumanReadableCommand(c, t));
  }
  return [getCommandDisplayString(command)];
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

export interface GetCommandsParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  customerId?: string;
  textSearch?: string;
  deviceType?: string;
}
