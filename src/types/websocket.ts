/**
 * WebSocket types matching the backend server message format.
 */

// telemetry, error - keep in mind that for now these topics can not be used as subscribe/unsubscribe actions, it is for 'subscribeDevices' action
export type Topic = 'telemetry' | 'error' | 'alarms';

export type SubscribeAction = `subscribe${Capitalize<Topic>}`;
export type UnsubscribeAction = `unsubscribe${Capitalize<Topic>}`;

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
