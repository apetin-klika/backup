import { AuthService } from './authService';
import { envVarsLoader } from '../utils/env-var-loader';
import type {
  ServerMessage,
  Topic,
  SubscriptionTopic,
  SubscribeAction,
  UnsubscribeAction,
} from '../types/websocket';

type MessageHandler = (data: ServerMessage) => void;

/**
 * Singleton WebSocket manager that maintains a single connection shared across
 * all components. Handles authentication via Cognito JWT token, automatic
 * reconnection with token refresh, and device subscription management.
 */
class WebSocketManager {
  private ws: WebSocket | null = null;
  private handlers = new Map<string, Set<MessageHandler>>();
  private topicRefCounts = new Map<SubscriptionTopic, number>();
  private deviceRefCounts = new Map<string, number>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private baseReconnectDelay = 1000;
  private _isConnected = false;
  private connectPromise: Promise<void> | null = null;
  private connectionChangeHandlers = new Set<(connected: boolean) => void>();

  get isConnected(): boolean {
    return this._isConnected;
  }

  /**
   * Connect to the WebSocket endpoint using a fresh Cognito ID token.
   * If already connected, resolves immediately.
   * If a connection attempt is in progress, returns the existing promise.
   */
  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) return;
    if (this.connectPromise) return this.connectPromise;

    this.connectPromise = this.doConnect();
    try {
      await this.connectPromise;
    } finally {
      this.connectPromise = null;
    }
  }

  private async doConnect(): Promise<void> {
    const wsEndpoint = envVarsLoader().wsEndpoint;
    if (!wsEndpoint) {
      console.warn('WebSocket endpoint not configured (VITE_WS_ENDPOINT)');
      return;
    }

    const session = await AuthService.getSession();
    const token = session.tokens?.idToken?.toString();
    if (!token) {
      console.warn('No auth token available for WebSocket connection');
      return;
    }

    return new Promise<void>((resolve, reject) => {
      this.ws = new WebSocket(
        `${wsEndpoint}?token=${encodeURIComponent(token)}`
      );

      this.ws.onopen = () => {
        this._isConnected = true;
        this.notifyConnectionChange();
        this.reconnectAttempts = 0;

        // Re-subscribe to previously subscribed generic topics
        if (this.topicRefCounts.size > 0) {
          for (const topic of this.topicRefCounts.keys()) {
            this.sendSubscribeAction(topic);
          }
        }

        // Re-subscribe to previously subscribed devices
        if (this.deviceRefCounts.size > 0) {
          this.sendSubscribeDevices([...this.deviceRefCounts.keys()]);
        }

        resolve();
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as ServerMessage;

          if (message.type === 'subscribedDevices') {
            this.handleSubscribedDevicesConfirmation(message.deviceIds);
          } else if (message.type === 'error') {
            console.warn('WebSocket server error:', message.message);
          }

          const typeHandlers = this.handlers.get(message.type);
          if (typeHandlers) {
            typeHandlers.forEach((handler) => handler(message));
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      this.ws.onerror = () => {
        // onerror is always followed by onclose, so handle reconnect there
        reject(new Error('WebSocket connection error'));
      };

      this.ws.onclose = (event) => {
        this._isConnected = false;
        this.notifyConnectionChange();
        this.ws = null;

        // Don't reconnect on intentional close (code 1000) or auth failure (4001)
        if (event.code !== 1000 && event.code !== 4001) {
          this.scheduleReconnect();
        }
      };
    });
  }

  /**
   * Reconnect with exponential backoff. Each reconnect attempt fetches
   * a fresh JWT token from Cognito, so the connection stays authenticated
   * even after the original token expires.
   */
  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn('WebSocket max reconnect attempts reached');
      return;
    }

    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts),
      30000
    );
    this.reconnectAttempts++;

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect();
      } catch {
        // connect() failure will trigger onclose → scheduleReconnect again
      }
    }, delay);
  }

  /**
   * Gracefully disconnect and clean up all state.
   */
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    // unsubscribe from all topics
    if (this.ws?.readyState === WebSocket.OPEN) {
      for (const topic of this.topicRefCounts.keys()) {
        this.sendUnsubscribeAction(topic);
      }
      // TODO need to debug devices unsubscribe since this is currently causing a WS error
      // {"type":"error","message":"None of the requested devices are accessible"}
      // this.sendSubscribeDevices([]);
    }

    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent further reconnect
    this.ws?.close(1000, 'Client disconnect');
    this.ws = null;
    this._isConnected = false;
    this.notifyConnectionChange();
    this.deviceRefCounts.clear();
    this.topicRefCounts.clear();
    this.handlers.clear();
    this.connectPromise = null;
  }

  /**
   * Subscribe to a generic topic stream.
   * Uses reference counting so duplicate subscribers don't cause duplicate network calls.
   */
  subscribe(topic: SubscriptionTopic): void {
    const prev = this.topicRefCounts.get(topic) ?? 0;
    this.topicRefCounts.set(topic, prev + 1);

    if (prev === 0 && this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscribeAction(topic);
    }
  }

  /**
   * Unsubscribe from a generic topic stream.
   * Sends unsubscribe to server only when the last local subscriber leaves.
   */
  unsubscribe(topic: SubscriptionTopic): void {
    const count = this.topicRefCounts.get(topic) ?? 0;
    if (count <= 1) {
      this.topicRefCounts.delete(topic);
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.sendUnsubscribeAction(topic);
      }
      return;
    }

    this.topicRefCounts.set(topic, count - 1);
  }

  /**
   * Subscribe to telemetry updates for the given device IDs.
   * Uses reference counting so multiple consumers can subscribe to the same device
   * and it only gets unsubscribed from the server when the last consumer leaves.
   */
  subscribeDevices(deviceIds: string[]): void {
    let changed = false;
    for (const id of deviceIds) {
      const prev = this.deviceRefCounts.get(id) ?? 0;
      this.deviceRefCounts.set(id, prev + 1);
      if (prev === 0) changed = true;
    }
    if (changed && this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscribeDevices([...this.deviceRefCounts.keys()]);
    }
  }

  /**
   * Unsubscribe from specific devices. Only sends an updated subscription list
   * to the server when the reference count for a device drops to zero.
   */
  unsubscribeDevices(deviceIds: string[]): void {
    let changed = false;
    for (const id of deviceIds) {
      const count = this.deviceRefCounts.get(id) ?? 0;
      if (count <= 1) {
        this.deviceRefCounts.delete(id);
        changed = true;
      } else {
        this.deviceRefCounts.set(id, count - 1);
      }
    }
    if (changed && this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscribeDevices([...this.deviceRefCounts.keys()]);
    }
  }

  /**
  * Register a handler for a specific message type (e.g. 'telemetry', 'subscribedDevices', 'error').
   * Returns an unsubscribe function.
   */
  on(type: Topic, handler: MessageHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);

    return () => {
      this.handlers.get(type)?.delete(handler);
    };
  }

  /**
   * Register a handler that fires whenever the connection status changes.
   * Returns an unsubscribe function.
   */
  onConnectionChange(handler: (connected: boolean) => void): () => void {
    this.connectionChangeHandlers.add(handler);
    return () => {
      this.connectionChangeHandlers.delete(handler);
    };
  }

  private notifyConnectionChange(): void {
    this.connectionChangeHandlers.forEach((h) => h(this._isConnected));
  }

  /**
   * Reconcile local ref-count map with the server's confirmed subscription list.
   * Devices the server rejected (e.g. due to authorization) are removed so they
   * are not re-subscribed on reconnect.
   */
  private handleSubscribedDevicesConfirmation(confirmedDeviceIds: string[]): void {
    const confirmedSet = new Set(confirmedDeviceIds);
    const rejectedIds: string[] = [];

    for (const deviceId of this.deviceRefCounts.keys()) {
      if (!confirmedSet.has(deviceId)) {
        rejectedIds.push(deviceId);
      }
    }

    if (rejectedIds.length > 0) {
      console.warn(
        'WebSocket: server rejected subscription for devices:',
        rejectedIds
      );
      for (const id of rejectedIds) {
        this.deviceRefCounts.delete(id);
      }
    }
  }

  private sendSubscribeDevices(deviceIds: string[]): void {
    this.ws?.send(JSON.stringify({ action: 'subscribeDevices', deviceIds }));
  }

  private topicToActionSuffix(topic: SubscriptionTopic): Capitalize<SubscriptionTopic> {
    return (topic.charAt(0).toUpperCase() + topic.slice(1)) as Capitalize<SubscriptionTopic>;
  }

  private sendSubscribeAction(topic: SubscriptionTopic): void {
    const action: SubscribeAction = `subscribe${this.topicToActionSuffix(topic)}`;
    this.ws?.send(JSON.stringify({ action }));
  }

  private sendUnsubscribeAction(topic: SubscriptionTopic): void {
    const action: UnsubscribeAction = `unsubscribe${this.topicToActionSuffix(topic)}`;
    this.ws?.send(JSON.stringify({ action }));
  }
}

export const wsManager = new WebSocketManager();
