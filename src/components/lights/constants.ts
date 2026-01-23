import type { LightCommand } from '../../store/api/devicesApi';
import type { DeviceSnapshot } from '../devices/map/utils';

export type LightsCommandType = 'ACTIVATE' | 'DEACTIVATE' | 'GET_RELAYS' | 'TOGGLE_RELAYS' | 'DETOGGLE_RELAYS';

type SimpleLightCommands = Extract<LightsCommandType, 'GET_RELAYS' | 'TOGGLE_RELAYS' | 'DETOGGLE_RELAYS'>;

export const LightsTypeCommands: Record<SimpleLightCommands, LightCommand['params']> = {
  GET_RELAYS: {
    type: 'getRelays',
    params: {
      'USW-Rel1': false,
    },
  },
  TOGGLE_RELAYS: {
    type: 'setRelay',
    params: {
      'USW-Rel1': true,
      'USW-Rel2': true,
    },
  },
  DETOGGLE_RELAYS: {
    type: 'setRelay',
    params: {
      'USW-Rel1': false,
      'USW-Rel2': false,
    },
  },
} as const;

const relayParamMap: Record<number, string> = {
  1: 'USW-Rel1',
  2: 'USW-Rel2',
  3: 'M2E1-Rel1',
  4: 'M2E1-Rel2',
  5: 'M2E2-Rel1',
  6: 'M2E2-Rel2',
  7: 'M2E3-Rel1',
  8: 'M2E3-Rel2',
};

export const buildLightsCommandPayload = (commandType: LightsCommandType, relayNumber?: number): LightCommand => {
  if ((commandType === 'ACTIVATE' || commandType === 'DEACTIVATE') && relayNumber) {
    return {
      type: 'LWC',
      params: {
        type: 'setRelay',
        params: {
          [relayParamMap[relayNumber]]: commandType === 'ACTIVATE' ? true : false,
        },
      },
    };
  }

  const commandParams = LightsTypeCommands[commandType as SimpleLightCommands];
  return {
    type: 'LWC',
    params: commandParams,
  };
};

export const RELAY_COUNT = 8;

export type LightBits = 'relay1' | 'relay2' | 'relay3' | 'relay4' | 'relay5' | 'relay6' | 'relay7' | 'relay8';

export const isLightsBitActive = (lightTelemetry: DeviceSnapshot, bitName: string): boolean => {
  return lightTelemetry[bitName] === 'On' || lightTelemetry[bitName] === '1';
};
