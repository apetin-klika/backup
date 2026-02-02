import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrevious } from './usePrevious';
import type { DeviceSnapshot } from '../components/devices/map/utils';

interface UseCommandProcessingProps {
  deviceSnapshot: DeviceSnapshot | undefined;
  updatePollingInterval: (newInterval: number) => void;
  compareTelemetry: (prev: DeviceSnapshot | undefined, next: DeviceSnapshot | undefined) => boolean;
}

const TIMEOUT_TO_RESET_POLLING_INTERVAL = 5 * 60 * 1000;
const POLLING_INTERVAL_PROCESSING_COMMAND = 5000;
const DEFAULT_POLLING_INTERVAL = 60000;

export const useCommandProcessing = ({
  deviceSnapshot,
  updatePollingInterval,
  compareTelemetry,
}: UseCommandProcessingProps) => {
  const [commandInProgress, setCommandInProgress] = useState(false);
  const commandProcessingTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const previousSnapshot = usePrevious<DeviceSnapshot | undefined>(deviceSnapshot);

  const handleFinishedCommandProcessing = useCallback(() => {
    updatePollingInterval(DEFAULT_POLLING_INTERVAL);
    setCommandInProgress(false);
    commandProcessingTimerRef.current = null;
  }, [updatePollingInterval]);

  const handleSendCommand = useCallback(() => {
    updatePollingInterval(POLLING_INTERVAL_PROCESSING_COMMAND);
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

    return () => {
      if (commandProcessingTimerRef.current) {
        clearTimeout(commandProcessingTimerRef.current);
      }
    };
  }, [commandInProgress, compareTelemetry, deviceSnapshot, handleFinishedCommandProcessing, previousSnapshot]);

  return {
    handleSendCommand,
    commandInProgress,
  };
};
