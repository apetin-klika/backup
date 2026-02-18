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

/**
 * For Siren status bits the Node.js script implementation done by Sam for production Thingsboard dashboard assuumes that "false" is "ok state" and should be "green", and "true" is "not ok state" and should be "grey". This function follows that logic to determine if a bit is active or not.
 * @param sirenTelemetry 
 * @param bitName 
 * @returns 
 */
export const isSirenBitGreenOrOk = (sirenTelemetry: DeviceSnapshot, bitName: string): boolean => {
  return sirenTelemetry[bitName] === 'false' || sirenTelemetry[bitName] === '0';
};

export const compareSirensTelemetry = (prev: DeviceSnapshot | undefined, curr: DeviceSnapshot | undefined): boolean => {
  if (prev === undefined || curr === undefined) return false;

  if (prev.sirenTimestamp !== curr.sirenTimestamp) return false;

  return true;
};
