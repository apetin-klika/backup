/**
 * WebSocket types matching the backend server message format.
 */

export type Action = 'subscribeDevices' | 'subscribeAlarms' | 'unsubscribeAlarms';

export type Topic = 'telemetry' | 'error' | 'unacknowledged_alarms_status';

export interface TelemetryPushMessage {
  type: 'telemetry';
  deviceId: string;
  timestamp: number;
  data: Record<string, string | number | null>;
}

export interface SubscribedDevicesMessage {
  type: 'subscribedDevices';
  deviceIds: string[];
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export interface AlarmStatusMessage {
  type: 'unacknowledged_alarms_status';
  hasUnacknowledgedAlarms: boolean;
}

export type ServerMessage = TelemetryPushMessage | SubscribedDevicesMessage | ErrorMessage | AlarmStatusMessage;
