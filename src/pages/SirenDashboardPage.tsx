import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import { EditSirenSettingsModal, type SirenSettingsFormData } from '../components/devices/EditSirenSettingsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { useGetDeviceByIdQuery, useSaveDeviceMutation } from '../store/api/devicesApi';
import { SirenControlPanel } from '../components/sirens/ControlPanel';
import { SirenAdvancedControls } from '../components/sirens/AdvancedControls/AdvancedControls';
import { useGetDeviceSnapshot } from '../store/api/telemetryApi';
import { useRoleUtils } from '../hooks/useRole';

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

  const [saveDevice, { isLoading: saveInProgress }] = useSaveDeviceMutation();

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
    await saveDevice({
      id: device!.id,
      name: device!.name,
      sirenConfig: {
        enabled: newSettings.sirenEnabled,
        primary: {
          host: newSettings.sirenPrimaryHost,
          port: parseInt(newSettings.sirenPrimaryPort, 10),
        },
        failover: {
          host: newSettings.sirenFailoverHost,
          port: parseInt(newSettings.sirenFailoverPort, 10),
        },
      },
    });

    showSuccess(t('pages.devices.siren.dashboard.settingsSaved'));
    setEditSettingsModalOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="h6">{t('pages.devices.siren.dashboard.title')}</Typography>

      <SirenControlPanel
        config={device?.sirenConfig}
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
              sirenConfig={device?.sirenConfig}
              sirenTelemetry={deviceSnapshot}
              onEditSettings={handleEditSettingsClick}
              isTelemetryLoading={isLoadingSnapshot}
              isDeviceLoading={isLoadingDevice}
            />
          </AccordionDetails>
        </Accordion>
      )}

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
