import type { LightCommand } from '../../store/api/devicesApi';
import type { DeviceSnapshot } from '../devices/map/utils';

export type LightsCommandType = 'ACTIVATE' | 'CYCLE' | 'DEACTIVATE' | 'DEACTIVATE_CYCLING' | 'GET_RELAYS';

export const LightsTypeCommands: Record<LightsCommandType, LightCommand['params']> = {
  ACTIVATE: {
    type: 'setRelay',
    params: {
      'USW-Rel1': true,
    },
  },
  CYCLE: {
    type: 'setRelay',
    params: {
      'USW-Rel2': true,
    },
  },
  DEACTIVATE: {
    type: 'setRelay',
    params: {
      'USW-Rel1': false,
    },
  },
  DEACTIVATE_CYCLING: {
    type: 'setRelay',
    params: {
      'USW-Rel2': false,
    },
  },
  GET_RELAYS: {
    type: 'getRelays',
    params: {
      'USW-Rel1': false,
    },
  },
} as const;

export const buildLightsCommandPayload = (commandType: LightsCommandType): LightCommand => {
  const commandParams = LightsTypeCommands[commandType];
  return {
    type: 'LIGHTS',
    params: commandParams,
  };
};

export const LIGHTS_BITS = ['relay1', 'relay2', 'relay3', 'relay4'];

export const isLightsBitActive = (lightTelemetry: DeviceSnapshot, bitName: string): boolean => {
  return lightTelemetry[bitName] === 'On' || lightTelemetry[bitName] === '1';
};
