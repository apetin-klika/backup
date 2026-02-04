import { Grid } from '@mui/material';
import type { LightsConfig } from '../../../types/device';
import { useSendCommandMutation } from '../../../store/api/devicesApi';
import { buildLightsCommandPayload, type LightsCommandType } from '../constants';
import { LightsCommandButtons } from './CommandButtons';
import { LightsInformation } from './LightsInformation';
import { LightsSettings } from './Settings';
import { LightsStatusBits } from './LightsStatusBits';
import type { DeviceSnapshot } from '../../devices/map/utils';
import { useNotification } from '../../../hooks/useNotification';
import { useTranslation } from 'react-i18next';
import { useRoleUtils } from '../../../hooks/useRole';
import { AppError, isFetchBaseQueryError } from '../../../types';

interface LightsAdvancedControlsProps {
  deviceId?: string;
  lightsConfig?: LightsConfig | null;
  lightsTelemetry?: DeviceSnapshot | null;
  onEditSettings: () => void;
  isTelemetryLoading?: boolean;
  isDeviceLoading?: boolean;
  commandProcessing?: boolean;
  onSendCommand: () => void;
}

export const LightsAdvancedControls: React.FC<LightsAdvancedControlsProps> = ({
  deviceId,
  lightsConfig,
  lightsTelemetry,
  onEditSettings,
  isTelemetryLoading,
  isDeviceLoading,
  commandProcessing,
  onSendCommand,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [sendCommand, { isLoading: commandInProgress }] = useSendCommandMutation();
  const { isTenantAdmin } = useRoleUtils();

  const handleSendCommandClick = async (commandType: LightsCommandType, relayNumber?: number) => {
    try {
      if (!deviceId) return;
      const command = buildLightsCommandPayload(commandType, relayNumber);
      await sendCommand({ ...command, deviceId }).unwrap();
      onSendCommand();
      showSuccess(t('pages.devices.crossingLights.commandSendSuccess'));
    } catch (error) {
      if (isFetchBaseQueryError(error)) {
        const appError = error.data as AppError;
        if (appError.errorCode === 'COMMAND_LIGHTS_INVALID_STATUS') {
          showError(t('pages.devices.crossingLights.relayAlreadyInDesiredState'));
          return;
        }
      }

      console.error('Error sending lights command:', error);
      showError(t('pages.devices.crossingLights.commandSendError'));
    }
  };

  return (
    <Grid container spacing={1} alignItems="stretch">
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 1, md: 1 } }}>
        <LightsCommandButtons
          onCommandButtonClick={handleSendCommandClick}
          commandInProgress={commandInProgress || commandProcessing}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 3, md: 2 } }}>
        <LightsInformation
          lightsTelemetry={lightsTelemetry || null}
          isLoading={isTelemetryLoading}
          commandProcessing={commandProcessing}
        />
      </Grid>

      {isTenantAdmin() && (
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 2, md: 3 } }}>
          <LightsSettings
            lightsConfig={lightsConfig || null}
            onEditSettings={onEditSettings}
            isLoading={isDeviceLoading}
          />
        </Grid>
      )}
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 4, md: 4 } }}>
        <LightsStatusBits
          lightsTelemetry={lightsTelemetry || null}
          isLoading={isTelemetryLoading}
          commandProcessing={commandProcessing}
        />
      </Grid>
    </Grid>
  );
};
