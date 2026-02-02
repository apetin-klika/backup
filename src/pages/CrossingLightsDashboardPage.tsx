import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Paper, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import {
  EditCrossingLightsSettingsModal,
  type CrossingLightsSettingsFormData,
} from '../components/devices/EditCrossingLightsSettingsModal';
import { useUpdateDeviceMutation } from '../store/api/devicesApi';
import { LightsControlPanel } from '../components/lights/ControlPanel';
import { LightsAdvancedControls } from '../components/lights/AdvancedControls/AdvancedControls';
import { useRoleUtils } from '../hooks/useRole';
import { isLWCDeviceData } from '../types/device';
import type { LWCDeviceData, LightsConfig } from '../types/device';
import SingleDeviceMap from '../components/devices/map/SingleDeviceMap';
import type { DeviceSnapshot } from '../components/devices/map/utils';
import type { BaseDeviceDashboardPageProps } from './BaseDeviceDashboardPage';
import { usePrevious } from '../hooks/usePrevious';
import { compareLightsTelemetry } from '../components/lights/constants';

type CrossingLightsDashboardPageProps = BaseDeviceDashboardPageProps;

const TIMEOUT_TO_RESET_POLLING_INTERVAL = 5 * 60 * 1000; // 5 minutes
const POLLING_INTERVAL_PROCESSING_COMMAND = 5000; // 5 seconds
const DEFAULT_POLLING_INTERVAL = 60000; // 60 seconds

export const CrossingLightsDashboardPage: React.FC<CrossingLightsDashboardPageProps> = ({
  device,
  deviceSnapshot,
  isDeviceLoading,
  isTelemetryLoading,
  updatePollingInterval,
}) => {
  const [commandInProgress, setCommandInProgress] = useState(false);
  const { t } = useTranslation();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();

  const canSeeAdvancedControls = isCustomerManager() || isTenantAdmin();

  const [updateDevice, { isLoading: saveInProgress }] = useUpdateDeviceMutation();

  const [editSettingsModalOpen, setEditSettingsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const commandProcessingTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const previousSnapshot = usePrevious<DeviceSnapshot | undefined>(deviceSnapshot);

  const handleEditSettingsClick = () => {
    setEditSettingsModalOpen(true);
  };

  const handleEditSettingsClose = () => {
    setEditSettingsModalOpen(false);
  };

  const handleEditSettingsSave = async (newSettings: CrossingLightsSettingsFormData) => {
    // Build the new LWCDeviceData for the data field (GPS is stored via telemetry, not here)
    const newData: Partial<LWCDeviceData> = {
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
    console.log('previousSnapshot:', previousSnapshot);
    console.log('deviceSnapshot:', deviceSnapshot);
    if (previousSnapshot && compareLightsTelemetry(previousSnapshot, deviceSnapshot) === false) {
      // New telemetry received, stop command processing state
      handleFinishedCommandProcessing();
    }

    return () => {
      if (commandProcessingTimerRef.current) {
        clearTimeout(commandProcessingTimerRef.current);
      }
    };
  }, [commandInProgress, deviceSnapshot, handleFinishedCommandProcessing, previousSnapshot]);

  // Convert device.data to legacy LightsConfig format for control panels
  // GPS coordinates come from telemetry (deviceSnapshot), not device.data
  const lightsConfig: LightsConfig | null = useMemo(() => {
    if (!device?.data || !isLWCDeviceData(device.data, device.type)) return null;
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
        lightsTelemetry={deviceSnapshot}
        onEditSettings={handleEditSettingsClick}
        commandInProgress={commandInProgress}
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
