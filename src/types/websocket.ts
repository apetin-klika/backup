/**
 * WebSocket types matching the backend server message format.
 */

export type Topic = 'telemetry' | 'error';
export type SubscriptionTopic = 'alarms';

export type SubscribeAction = `subscribe${Capitalize<SubscriptionTopic>}`;
export type UnsubscribeAction = `unsubscribe${Capitalize<SubscriptionTopic>}`;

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
