import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import {
  EditCrossingLightsSettingsModal,
  type CrossingLightsSettingsFormData,
} from '../components/devices/EditCrossingLightsSettingsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { useGetDeviceByIdQuery, useSaveDeviceMutation } from '../store/api/devicesApi';
import { LightsControlPanel } from '../components/lights/ControlPanel';
import { LightsAdvancedControls } from '../components/lights/AdvancedControls/AdvancedControls';
import { useGetDeviceSnapshot } from '../store/api';
import { useRoleUtils } from '../hooks/useRole';
import { isLWCDeviceData } from '../types/device';
import type { LWCDeviceData, LightsConfig } from '../types/device';

export const CrossingLightsDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();

  const canSeeAdvancedControls = isCustomerManager() || isTenantAdmin();

  // Fetch dashboard and device data for breadcrumbs
  const { data: dashboard } = useGetDashboardByIdQuery(dashboardId!, {
    skip: !dashboardId,
  });
  const { data: device, isLoading: isDeviceLoading } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const { data: deviceSnapshot, isLoading: isTelemetryLoading } = useGetDeviceSnapshot(deviceId);

  const [saveDevice, { isLoading: saveInProgress }] = useSaveDeviceMutation();

  useEffect(() => {
    if (dashboard?.title && dashboardId && breadcrumbContext) {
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
    if (device?.name && deviceId && breadcrumbContext) {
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

  const handleEditSettingsSave = async (newSettings: CrossingLightsSettingsFormData) => {
    // Build the new LWCDeviceData for the data field
    const newData: LWCDeviceData = {
      lightsEnabled: newSettings.lightsEnabled,
      primaryHost: newSettings.lightsPrimaryHost,
      primaryPort: parseInt(newSettings.lightsPrimaryPort, 10),
      failoverHost: newSettings.lightsFailoverHost,
      failoverPort: parseInt(newSettings.lightsFailoverPort, 10),
      // Preserve existing latitude/longitude if present
      latitude: (device?.data && isLWCDeviceData(device.data, device.type)) 
        ? device.data.latitude : '',
      longitude: (device?.data && isLWCDeviceData(device.data, device.type)) 
        ? device.data.longitude : '',
    };

    await saveDevice({
      id: device!.id,
      name: device!.name,
      data: newData,
    });

    showSuccess(t('pages.devices.crossingLights.dashboard.settingsSaved'));
    setEditSettingsModalOpen(false);
  };

  // Convert device.data to legacy LightsConfig format for control panels
  const lightsConfig: LightsConfig | null = useMemo(() => {
    if (!device?.data || !isLWCDeviceData(device.data, device.type)) return null;
    const data = device.data;
    return {
      enabled: data.lightsEnabled,
      primary: { host: data.primaryHost, port: data.primaryPort },
      failover: { host: data.failoverHost, port: data.failoverPort },
      coordinates: { latitude: data.latitude, longitude: data.longitude },
    };
  }, [device?.data, device?.type]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="h6">{t('pages.devices.crossingLights.dashboard.title')}</Typography>

      <LightsControlPanel
        config={lightsConfig}
        lightsTelemetry={deviceSnapshot}
        onEditSettings={handleEditSettingsClick}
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
              deviceId={deviceId!}
              lightsConfig={lightsConfig}
              lightsTelemetry={deviceSnapshot || null}
              onEditSettings={handleEditSettingsClick}
              isDeviceLoading={isDeviceLoading}
              isTelemetryLoading={isTelemetryLoading}
            />
          </AccordionDetails>
        </Accordion>
      )}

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
