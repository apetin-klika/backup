import type { SirenCommand, SirenCommandParam } from '../../store/api/devicesApi';
import type { DeviceSnapshot } from '../devices/map/utils';

export type SirenCommandType =
  | 'ARM'
  | 'DISARM'
  | 'CANCEL'
  | 'REPORT'
  | 'RESET'
  | 'WAIL'
  | 'PUBLIC_ADDRESS'
  | 'QUIET_TEST';

export const SirenTypeCommands: Record<SirenCommandType, SirenCommandParam> = {
  ARM: '*_ARM__',
  DISARM: '*DISARM',
  CANCEL: '*CANCEL',
  REPORT: '*REPORT',
  RESET: '*RESET_',
  WAIL: '*_WAIL_',
  PUBLIC_ADDRESS: '*_VOICE',
  QUIET_TEST: '*Q_TEST',
} as const;

export const buildSirenCommandPayload = (commandType: SirenCommandType): SirenCommand => {
  return {
    type: 'SIREN',
    params: {
      command: SirenTypeCommands[commandType],
    },
  };
};

export const SIREN_BITS = [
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

export const isSirenBitActive = (sirenTelemetry: DeviceSnapshot, bitName: string): boolean => {
  return sirenTelemetry[bitName] === 'True' || sirenTelemetry[bitName] === '1';
};
