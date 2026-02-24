import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrevious } from './usePrevious';
import type { DeviceSnapshot } from '../components/devices/map/utils';
import { compareSirensTelemetry } from '../components/sirens/constants';
import { compareLightsTelemetry } from '../components/lights/constants';
import { wsManager } from '../services/websocketManager';

interface UseCommandProcessingProps {
  deviceSnapshot: DeviceSnapshot | undefined;
  updatePollingInterval: (newInterval: number) => void;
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

export const useCommandProcessing = ({ deviceSnapshot, updatePollingInterval }: UseCommandProcessingProps) => {
  const [commandInProgress, setCommandInProgress] = useState(false);
  const commandProcessingTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const previousSnapshot = usePrevious<DeviceSnapshot | undefined>(deviceSnapshot);

  const handleFinishedCommandProcessing = useCallback(() => {
    updatePollingInterval(wsManager.isConnected ? WS_CONNECTED_POLLING_INTERVAL : DEFAULT_POLLING_INTERVAL);
    setCommandInProgress(false);
    clearTimeout(commandProcessingTimerRef.current!);
  }, [updatePollingInterval]);

  const handleSendCommand = useCallback(() => {
    updatePollingInterval(wsManager.isConnected ? WS_CONNECTED_POLLING_INTERVAL : POLLING_INTERVAL_PROCESSING_COMMAND);
    setCommandInProgress(true);

    commandProcessingTimerRef.current = setTimeout(() => {
      handleFinishedCommandProcessing();
    }, TIMEOUT_TO_RESET_POLLING_INTERVAL);
  }, [handleFinishedCommandProcessing, updatePollingInterval]);

  useEffect(() => {
    if (previousSnapshot && compareTelemetry(previousSnapshot, deviceSnapshot) === false) {
      // New telemetry received, stop command processing state
      handleFinishedCommandProcessing();
    }
  }, [commandInProgress, deviceSnapshot, handleFinishedCommandProcessing, previousSnapshot]);

  return {
    handleSendCommand,
    commandInProgress,
  };
};
