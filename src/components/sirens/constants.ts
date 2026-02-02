import type { SirenCommand, SirenCommandParam } from '../../store/api/devicesApi';
import type { DeviceSnapshot } from '../devices/map/utils';

export const buildSirenCommandPayload = (commandType: SirenCommandParam): SirenCommand => {
  return {
    type: 'HWWS',
    params: {
      command: commandType,
    },
  };
};

export type SirenBits =
  | 'sirenAmplifier1'
  | 'sirenAmplifier2'
  | 'sirenAmplifier3'
  | 'sirenAmplifier4'
  | 'sirenAmplifier5'
  | 'sirenAmplifier6'
  | 'sirenAmplifier7'
  | 'sirenAmplifier8'
  | 'sirenAmplifier9'
  | 'sirenAmplifier10'
  | 'sirenAmplifier11'
  | 'sirenAmplifier12'
  | 'sirenBattery'
  | 'sirenMasterCurrent'
  | 'sirenAudioB'
  | 'sirenAudioA'
  | 'sirenIntrusion'
  | 'sirenSpareInput'
  | 'sirenAcPower'
  | 'sirenCharger'
  | 'sirenRotation'
  | 'sirenFalseAlarm';

export const AMPLIFIER_ZONE_BITS = 6;

export const isSirenBitActive = (sirenTelemetry: DeviceSnapshot, bitName: string): boolean => {
  return sirenTelemetry[bitName] === 'true' || sirenTelemetry[bitName] === '1';
};

const fieldsToCompare = [
  'sirenAmplifier1',
  'sirenAmplifier2',
  'sirenAmplifier3',
  'sirenAmplifier4',
  'sirenAmplifier5',
  'sirenAmplifier6',
  'sirenAmplifier7',
  'sirenAmplifier8',
  'sirenAmplifier9',
  'sirenAmplifier10',
  'sirenAmplifier11',
  'sirenAmplifier12',
  'sirenBattery',
  'sirenMasterCurrent',
  'sirenAudioB',
  'sirenAudioA',
  'sirenIntrusion',
  'sirenSpareInput',
  'sirenAcPower',
  'sirenCharger',
  'sirenRotation',
  'sirenFalseAlarm',
];

export const compareSirensTelemetry = (prev: DeviceSnapshot | undefined, curr: DeviceSnapshot | undefined): boolean => {
  if (prev === undefined || curr === undefined) return false;

  for (const field of fieldsToCompare) {
    if (prev[field] !== curr[field]) {
      return false;
    }
  }

  return true;
};
