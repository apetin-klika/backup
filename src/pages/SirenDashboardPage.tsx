import React, { useState, useMemo } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Paper, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import { EditSirenSettingsModal, type SirenSettingsFormData } from '../components/devices/EditSirenSettingsModal';
import { useUpdateDeviceMutation } from '../store/api/devicesApi';
import { SirenControlPanel } from '../components/sirens/ControlPanel';
import { SirenAdvancedControls } from '../components/sirens/AdvancedControls/AdvancedControls';
import { useRoleUtils } from '../hooks/useRole';
import { isHWWSDeviceConfiguration } from '../types/device';
import type { HWWSDeviceConfiguration, SirenConfig } from '../types/device';
import SingleDeviceMap from '../components/devices/map/SingleDeviceMap';
import type { DeviceSnapshot } from '../components/devices/map/utils';
import type { BaseDeviceDashboardPageProps } from './BaseDeviceDashboardPage';
import { useCommandProcessing } from '../hooks/useCommandProcessing';

type SirenDashboardPageProps = BaseDeviceDashboardPageProps;

export const SirenDashboardPage: React.FC<SirenDashboardPageProps> = ({
  device,
  deviceSnapshot,
  isDeviceLoading,
  isTelemetryLoading,
  updatePollingInterval,
}) => {
  const { t } = useTranslation();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();

  const canSeeAdvancedControls = isCustomerManager() || isTenantAdmin();

  const [updateDevice, { isLoading: saveInProgress }] = useUpdateDeviceMutation();

  const [editSettingsModalOpen, setEditSettingsModalOpen] = useState(false);
  const { showSuccess, showError } = useNotification();

  const { handleSendCommand, commandInProgress } = useCommandProcessing({
    deviceSnapshot,
    updatePollingInterval,
    onCommandProcessed: (snapshot) => {
      const status = snapshot.sirenStatus ? String(snapshot.sirenStatus).toLowerCase() : '';
      if (status === 'error' || status === 'connection timeout' || status === 'no connection') {
        showError(t('pages.devices.siren.commandDeviceError', { error: snapshot.sirenStatus }));
      } else {
        showSuccess(t('pages.devices.siren.commandExecutedSuccess'));
      }
    },
    onCommandTimeout: () => {
      showError(t('pages.devices.siren.commandNoResponse'));
    },
  });

  const handleEditSettingsClick = () => {
    setEditSettingsModalOpen(true);
  };

  const handleEditSettingsClose = () => {
    setEditSettingsModalOpen(false);
  };

  const handleEditSettingsSave = async (newSettings: SirenSettingsFormData) => {
    // Build the new HWWSDeviceData for the data field (GPS is stored via telemetry, not here)
    const newData: Partial<HWWSDeviceConfiguration> = {
      sirenEnabled: newSettings.sirenEnabled,
    };

    if (isTenantAdmin()) {
      newData.primaryHost = newSettings.sirenPrimaryHost;
      newData.primaryPort = parseInt(newSettings.sirenPrimaryPort, 10);
      if (newSettings.sirenFailoverHost) {
        newData.failoverHost = newSettings.sirenFailoverHost;
      }
      if (newSettings.sirenFailoverPort) {
        newData.failoverPort = parseInt(newSettings.sirenFailoverPort, 10);
      }
    }

    await updateDevice({
      id: device!.id,
      name: device!.name,
      type: device!.type,
      data: newData,
    });

    showSuccess(t('pages.devices.siren.dashboard.settingsSaved'));
    setEditSettingsModalOpen(false);
  };

  // Convert device.data to legacy SirenConfig format for control panels
  // GPS coordinates come from telemetry (deviceSnapshot), not device.data
  const sirenConfig: SirenConfig | null = useMemo(() => {
    if (!device?.data || !isHWWSDeviceConfiguration(device.data, device.type)) return null;
    const data = device.data;
    const config: SirenConfig = {
      enabled: data.sirenEnabled,
      primary: { host: data.primaryHost, port: data.primaryPort },
      coordinates: {
        latitude: deviceSnapshot?.lat?.toString() || '',
        longitude: deviceSnapshot?.lon?.toString() || '',
      },
    };
    // Only include failover if both host and port are defined
    if (data.failoverHost && data.failoverPort) {
      config.failover = { host: data.failoverHost, port: data.failoverPort };
    }
    return config;
  }, [device?.data, device?.type, deviceSnapshot]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, padding: 2 }}>
      <Typography variant="h6">{t('pages.devices.siren.dashboard.title')}</Typography>

      <SirenControlPanel
        config={sirenConfig}
        sirenTelemetry={deviceSnapshot}
        onEditSettings={handleEditSettingsClick}
        commandInProgress={commandInProgress}
      />

      {canSeeAdvancedControls && (
        <Accordion defaultExpanded={false} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {t('pages.devices.siren.dashboard.advancedControl')}
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <SirenAdvancedControls
              deviceId={device?.id}
              sirenConfig={sirenConfig}
              sirenTelemetry={deviceSnapshot}
              onEditSettings={handleEditSettingsClick}
              isTelemetryLoading={isTelemetryLoading}
              isDeviceLoading={isDeviceLoading}
              commandProcessing={commandInProgress}
              onSendCommand={handleSendCommand}
            />
          </AccordionDetails>
        </Accordion>
      )}
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 1 }}>
        <Box sx={{ height: { xs: '280px', md: '420px', xl: '500px' }, width: '100%' }}>
          <SingleDeviceMap
            item={deviceSnapshot || ({} as DeviceSnapshot)}
            isLoading={isTelemetryLoading}
            deviceData={device?.data}
            deviceType={device?.type || ''}
          />
        </Box>
      </Paper>

      <EditSirenSettingsModal
        open={editSettingsModalOpen}
        onClose={handleEditSettingsClose}
        onSave={handleEditSettingsSave}
        device={device}
        saveInProgress={saveInProgress}
      />
    </Box>
  );
};
