/**
 * WebSocket types matching the backend server message format.
 */

export interface TelemetryPushMessage {
  type: 'telemetry';
  deviceId: string;
  timestamp: number;
  data: Record<string, string | number | null>;
}

export interface SubscribedMessage {
  type: 'subscribed';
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

export type ServerMessage = TelemetryPushMessage | SubscribedMessage | ErrorMessage | AlarmStatusMessage;
