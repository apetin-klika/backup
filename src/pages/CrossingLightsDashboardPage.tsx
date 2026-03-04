import React, { useState, useMemo } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Paper, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import {
  EditCrossingLightsSettingsModal,
  type CrossingLightsSettingsFormData,
} from '../components/devices/EditCrossingLightsSettingsModal';
import { useSendCommandMutation, useUpdateDeviceMutation } from '../store/api/devicesApi';
import { buildLightsCommandPayload, isLightsBitActive } from '../components/lights/constants';
import { AppError, isFetchBaseQueryError } from '../types';
import { LightsControlPanel } from '../components/lights/ControlPanel';
import { LightsAdvancedControls } from '../components/lights/AdvancedControls/AdvancedControls';
import { useRoleUtils } from '../hooks/useRole';
import { isLWCDeviceConfiguration } from '../types/device';
import type { LWCDeviceConfiguration, LightsConfig } from '../types/device';
import SingleDeviceMap from '../components/devices/map/SingleDeviceMap';
import type { DeviceSnapshot } from '../components/devices/map/utils';
import type { BaseDeviceDashboardPageProps } from './BaseDeviceDashboardPage';
import { useCommandProcessing } from '../hooks/useCommandProcessing';

type CrossingLightsDashboardPageProps = BaseDeviceDashboardPageProps;

export const CrossingLightsDashboardPage: React.FC<CrossingLightsDashboardPageProps> = ({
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
  const [sendCommand, { isLoading: sendingCommand }] = useSendCommandMutation();

  const [editSettingsModalOpen, setEditSettingsModalOpen] = useState(false);
  const { showSuccess, showError, showInfo } = useNotification();

  // Compute lights state from telemetry
  const areLightsOn = deviceSnapshot
    ? isLightsBitActive(deviceSnapshot, 'relay1Status') || isLightsBitActive(deviceSnapshot, 'relay2Status')
    : false;
  const lightStatusOn = deviceSnapshot?.lightStatus === '1';

  const { handleSendCommand, commandInProgress } = useCommandProcessing({
    deviceSnapshot,
    updatePollingInterval,
    onCommandProcessed: (snapshot) => {
      if (snapshot.switchStatus === 'error' || (snapshot.lightError && String(snapshot.lightError).trim() !== '')) {
        showError(t('pages.devices.crossingLights.commandDeviceError', { error: snapshot.lightError || t('pages.devices.crossingLights.commandUnknownError') }));
      } else {
        showSuccess(t('pages.devices.crossingLights.commandExecutedSuccess'));
      }
    },
    onCommandTimeout: () => {
      showError(t('pages.devices.crossingLights.commandNoResponse'));
    },
  });

  const handleEditSettingsClick = () => {
    setEditSettingsModalOpen(true);
  };

  const handleToggleLights = async () => {
    try {
      const commandType = areLightsOn ? 'DETOGGLE_RELAYS' : 'TOGGLE_RELAYS';
      const command = buildLightsCommandPayload(commandType);
      await sendCommand({ ...command, deviceId: device.id }).unwrap();
      handleSendCommand();
      showInfo(t('pages.devices.crossingLights.commandSent'));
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

  const handleEditSettingsClose = () => {
    setEditSettingsModalOpen(false);
  };

  const handleEditSettingsSave = async (newSettings: CrossingLightsSettingsFormData) => {
    // Build the new LWCDeviceData for the data field (GPS is stored via telemetry, not here)
    const newData: Partial<LWCDeviceConfiguration> = {
      lightsEnabled: newSettings.lightsEnabled,
    };

    if (isTenantAdmin()) {
      newData.primaryHost = newSettings.lightsPrimaryHost;
      newData.primaryPort = parseInt(newSettings.lightsPrimaryPort, 10);
      if (newSettings.lightsFailoverHost) {
        newData.failoverHost = newSettings.lightsFailoverHost;
      }
      if (newSettings.lightsFailoverPort) {
        newData.failoverPort = parseInt(newSettings.lightsFailoverPort, 10);
      }
    }

    await updateDevice({
      id: device!.id,
      name: device!.name,
      type: device!.type,
      data: newData,
    });

    showSuccess(t('pages.devices.crossingLights.dashboard.settingsSaved'));
    setEditSettingsModalOpen(false);
  };

  // Convert device.data to legacy LightsConfig format for control panels
  // GPS coordinates come from telemetry (deviceSnapshot), not device.data
  const lightsConfig: LightsConfig | null = useMemo(() => {
    if (!device?.data || !isLWCDeviceConfiguration(device.data, device.type)) return null;
    const data = device.data;
    const config: LightsConfig = {
      enabled: data.lightsEnabled,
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
      <Typography variant="h6">{t('pages.devices.crossingLights.dashboard.title')}</Typography>

      <LightsControlPanel
        config={lightsConfig}
        areLightsOn={areLightsOn}
        lightStatusOn={lightStatusOn}
        onEditSettings={handleEditSettingsClick}
        onToggleLights={handleToggleLights}
        commandInProgress={commandInProgress || sendingCommand}
      />

      {canSeeAdvancedControls && (
        <Accordion defaultExpanded={false} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {t('pages.devices.crossingLights.dashboard.advancedControl')}
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <LightsAdvancedControls
              deviceId={device.id}
              lightsConfig={lightsConfig}
              lightsTelemetry={deviceSnapshot || null}
              onEditSettings={handleEditSettingsClick}
              isDeviceLoading={isDeviceLoading}
              isTelemetryLoading={isTelemetryLoading}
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

      <EditCrossingLightsSettingsModal
        open={editSettingsModalOpen}
        onClose={handleEditSettingsClose}
        onSave={handleEditSettingsSave}
        device={device}
        saveInProgress={saveInProgress}
      />
    </Box>
  );
};
