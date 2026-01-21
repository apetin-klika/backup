import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Accordion, AccordionDetails, AccordionSummary, Box, Paper, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import { EditSirenSettingsModal, type SirenSettingsFormData } from '../components/devices/EditSirenSettingsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { useGetDeviceByIdQuery, useUpdateDeviceMutation } from '../store/api/devicesApi';
import { SirenControlPanel } from '../components/sirens/ControlPanel';
import { SirenAdvancedControls } from '../components/sirens/AdvancedControls/AdvancedControls';
import { useGetDeviceSnapshot } from '../store/api/telemetryApi';
import { useRoleUtils } from '../hooks/useRole';
import { isHWWSDeviceData } from '../types/device';
import type { HWWSDeviceData, SirenConfig } from '../types/device';
import SingleDeviceMap from '../components/devices/map/SingleDeviceMap';
import type { DeviceSnapshot } from '../components/devices/map/utils';

export const SirenDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();

  const canSeeAdvancedControls = isCustomerManager() || isTenantAdmin();

  // Fetch dashboard and device data for breadcrumbs
  const { data: dashboard } = useGetDashboardByIdQuery(dashboardId!, {
    skip: !dashboardId,
  });
  const { data: device, isLoading: isLoadingDevice } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const { data: deviceSnapshot, isLoading: isLoadingSnapshot } = useGetDeviceSnapshot(deviceId);

  const [updateDevice, { isLoading: saveInProgress }] = useUpdateDeviceMutation();

  useEffect(() => {
    if (dashboard && dashboardId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: dashboardId,
        name: dashboard.title,
        type: 'dashboard',
      });
    }

    return () => {
      if (dashboardId && breadcrumbContext) {
        breadcrumbContext.removeEntity(dashboardId);
      }
    };
  }, [dashboard?.title, dashboardId]);

  useEffect(() => {
    if (device && deviceId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: deviceId,
        name: device.name,
        type: 'device',
      });
    }

    return () => {
      if (deviceId && breadcrumbContext) {
        breadcrumbContext.removeEntity(deviceId);
      }
    };
  }, [device?.name, deviceId]);

  const [editSettingsModalOpen, setEditSettingsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleEditSettingsClick = () => {
    setEditSettingsModalOpen(true);
  };

  const handleEditSettingsClose = () => {
    setEditSettingsModalOpen(false);
  };

  const handleEditSettingsSave = async (newSettings: SirenSettingsFormData) => {
    // Build the new HWWSDeviceData for the data field (GPS is stored via telemetry, not here)
    const newData: Partial<HWWSDeviceData> = {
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
    if (!device?.data || !isHWWSDeviceData(device.data, device.type)) return null;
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="h6">{t('pages.devices.siren.dashboard.title')}</Typography>

      <SirenControlPanel
        config={sirenConfig}
        sirenTelemetry={deviceSnapshot}
        onEditSettings={handleEditSettingsClick}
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
              isTelemetryLoading={isLoadingSnapshot}
              isDeviceLoading={isLoadingDevice}
            />
          </AccordionDetails>
        </Accordion>
      )}
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 1 }}>
        <Box sx={{ height: { xs: '280px', md: '420px', xl: '500px' }, width: '100%' }}>
          <SingleDeviceMap
            item={deviceSnapshot || ({} as DeviceSnapshot)}
            isLoading={isLoadingSnapshot}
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
