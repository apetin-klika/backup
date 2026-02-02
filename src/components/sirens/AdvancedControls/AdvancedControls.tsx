import { Grid } from '@mui/material';
import type { SirenConfig } from '../../../types/device';
import { useSendCommandMutation, type SirenCommandParam } from '../../../store/api/devicesApi';
import { buildSirenCommandPayload } from '../constants';
import type { DeviceSnapshot } from '../../devices/map/utils';
import { SirenCommandButtons } from './CommandButtons';
import { SirenInformation } from './SirenInformation';
import { SirenSettings } from './Settings';
import { SirenStatusBits } from './SirenStatusBits';
import { useNotification } from '../../../hooks/useNotification';
import { useTranslation } from 'react-i18next';
import { useRoleUtils } from '../../../hooks/useRole';

interface SirenAdvancedControlsProps {
  deviceId?: string;
  sirenConfig?: SirenConfig | null;
  sirenTelemetry?: DeviceSnapshot;
  onEditSettings: () => void;
  isTelemetryLoading?: boolean;
  isDeviceLoading?: boolean;
  commandProcessing?: boolean;
  onSendCommand: () => void;
}

export const SirenAdvancedControls: React.FC<SirenAdvancedControlsProps> = ({
  deviceId,
  sirenConfig,
  sirenTelemetry,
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

  const handleSendCommandClick = async (commandType: SirenCommandParam) => {
    try {
      if (!deviceId) return;

      const command = buildSirenCommandPayload(commandType);

      await sendCommand({ ...command, deviceId }).unwrap();
      onSendCommand();
      showSuccess(t('pages.devices.siren.commandSendSuccess'));
    } catch (error) {
      console.error('Error sending siren command:', error);
      showError(t('pages.devices.siren.commandSendError'));
    }
  };

  return (
    <Grid container spacing={1} alignItems="stretch">
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 1, md: 1 } }}>
        <SirenCommandButtons
          onCommandButtonClick={handleSendCommandClick}
          commandInProgress={commandInProgress || commandProcessing}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 3, md: 2 } }}>
        <SirenInformation
          sirenTelemetry={sirenTelemetry || null}
          isLoading={isTelemetryLoading}
          commandProcessing={commandProcessing}
        />
      </Grid>

      {isTenantAdmin() && (
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 2, md: 3 } }}>
          <SirenSettings
            sirenConfig={sirenConfig || null}
            onEditSettings={onEditSettings}
            isLoading={isDeviceLoading}
          />
        </Grid>
      )}
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 4, md: 4 } }}>
        <SirenStatusBits
          sirenTelemetry={sirenTelemetry || null}
          isLoading={isTelemetryLoading}
          commandProcessing={commandProcessing}
        />
      </Grid>
    </Grid>
  );
};
