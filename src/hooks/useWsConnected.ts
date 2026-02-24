import { useEffect, useState } from 'react';
import { wsManager } from '../services/websocketManager';

/**
 * Returns a reactive boolean indicating whether the WebSocket is currently connected.
 * Components using this hook will re-render when the connection status changes.
 */
export function useWsConnected(): boolean {
  const [connected, setConnected] = useState(wsManager.isConnected);

  useEffect(() => {
    // Sync in case status changed between initial render and effect registration
    setConnected(wsManager.isConnected);
    return wsManager.onConnectionChange(setConnected);
  }, []);

  return connected;
}
