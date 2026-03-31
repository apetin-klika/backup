import type { AlarmStatusMessage } from '../types/websocket';

export const getHasUnacknowledgedFromWsMessage = (message: unknown): boolean | null => {
  if (!message || typeof message !== 'object') {
    return null;
  }

  const statusMessage = message as AlarmStatusMessage;

  if (typeof statusMessage.hasUnacknowledgedAlarms === 'boolean') {
    return statusMessage.hasUnacknowledgedAlarms;
  }

  return null;
};
