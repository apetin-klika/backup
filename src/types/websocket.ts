/**
 * WebSocket types matching the backend server message format.
 */
import type { Alarm } from "./alarm";

export type Topic = 'telemetry' | 'error' | 'newAlarm';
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

export interface AlarmMessage {
  type: 'newAlarm';
  alarm: Alarm;
}

export type ServerMessage = TelemetryPushMessage | SubscribedDevicesMessage | ErrorMessage | AlarmMessage;
