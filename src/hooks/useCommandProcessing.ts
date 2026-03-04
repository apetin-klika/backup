import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrevious } from './usePrevious';
import type { DeviceSnapshot } from '../components/devices/map/utils';
import { compareSirensTelemetry } from '../components/sirens/constants';
import { compareLightsTelemetry } from '../components/lights/constants';
import { wsManager } from '../services/websocketManager';

interface UseCommandProcessingProps {
  deviceSnapshot: DeviceSnapshot | undefined;
  updatePollingInterval: (newInterval: number) => void;
  /** Called when new telemetry arrives while a command is in progress. */
  onCommandProcessed?: (snapshot: DeviceSnapshot) => void;
  /** Called when the command processing times out without receiving new telemetry. */
  onCommandTimeout?: () => void;
}

const TIMEOUT_TO_RESET_POLLING_INTERVAL = 15 * 1000;
const POLLING_INTERVAL_PROCESSING_COMMAND = 1000;
const DEFAULT_POLLING_INTERVAL = 5000;
const WS_CONNECTED_POLLING_INTERVAL = 5 * 60 * 1000; // 5 minutes

const compareTelemetry = (prev: DeviceSnapshot | undefined, next: DeviceSnapshot | undefined): boolean => {
  if (!prev || !next) {
    return false;
  }

  if (prev.type === 'HWWS') {
    return compareSirensTelemetry(prev, next);
  }

  if (prev.type === 'LWC') {
    return compareLightsTelemetry(prev, next);
  }

  return false;
};

export const useCommandProcessing = ({
  deviceSnapshot,
  updatePollingInterval,
  onCommandProcessed,
  onCommandTimeout,
}: UseCommandProcessingProps) => {
  const [commandInProgress, setCommandInProgress] = useState(false);
  const commandProcessingTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const previousSnapshot = usePrevious<DeviceSnapshot | undefined>(deviceSnapshot);

  // Use refs to avoid stale closures in effects and timers
  const onCommandProcessedRef = useRef(onCommandProcessed);
  onCommandProcessedRef.current = onCommandProcessed;
  const onCommandTimeoutRef = useRef(onCommandTimeout);
  onCommandTimeoutRef.current = onCommandTimeout;

  const handleFinishedCommandProcessing = useCallback(() => {
    updatePollingInterval(wsManager.isConnected ? WS_CONNECTED_POLLING_INTERVAL : DEFAULT_POLLING_INTERVAL);
    setCommandInProgress(false);
    clearTimeout(commandProcessingTimerRef.current!);
  }, [updatePollingInterval]);

  const handleSendCommand = useCallback(() => {
    updatePollingInterval(wsManager.isConnected ? WS_CONNECTED_POLLING_INTERVAL : POLLING_INTERVAL_PROCESSING_COMMAND);
    setCommandInProgress(true);

    commandProcessingTimerRef.current = setTimeout(() => {
      onCommandTimeoutRef.current?.();
      handleFinishedCommandProcessing();
    }, TIMEOUT_TO_RESET_POLLING_INTERVAL);
  }, [handleFinishedCommandProcessing, updatePollingInterval]);

  useEffect(() => {
    if (previousSnapshot && compareTelemetry(previousSnapshot, deviceSnapshot) === false) {
      // New telemetry received while command was in progress — notify caller with result
      if (commandInProgress && deviceSnapshot) {
        onCommandProcessedRef.current?.(deviceSnapshot);
      }
      handleFinishedCommandProcessing();
    }
  }, [commandInProgress, deviceSnapshot, handleFinishedCommandProcessing, previousSnapshot]);

  return {
    handleSendCommand,
    commandInProgress,
  };
};
