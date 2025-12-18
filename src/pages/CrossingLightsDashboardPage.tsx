import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Grid,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Edit as EditIcon, ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../hooks/useNotification';
import { EditCrossingLightsSettingsModal } from '../components/devices/EditCrossingLightsSettingsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { useGetDeviceByIdQuery } from '../store/api/devicesApi';

export const CrossingLightsDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  
  // Fetch dashboard and device data for breadcrumbs
  const { data: dashboard } = useGetDashboardByIdQuery(dashboardId!, {
    skip: !dashboardId,
  });
  const { data: device } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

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

  const lightsTelemetry = useMemo(() => {
    const now = new Date();
    const minutesAgo = Math.floor(Math.random() * 240);
    const lastCommandDate = new Date(now.getTime() - minutesAgo * 60_000);
    const connectionStates = ['Connected', 'Connecting', 'Failover'] as const;
    const statuses = ['OK', 'Warning', 'Fault'] as const;
    const cyclingStatuses = ['Cycling', 'Light Off'] as const;
    const lastCommands = [
      'ACTIVATE_RELAY_1',
      'DEACTIVATE_RELAY_1',
      'ACTIVATE_RELAY_2',
      'DEACTIVATE_RELAY_2',
      'GET_RELAYS',
    ] as const;

    return {
      lastCommandDateText: lastCommandDate.toLocaleString(),
      connectionState: connectionStates[Math.floor(Math.random() * connectionStates.length)],
      status: statuses[Math.floor(Math.random() * statuses.length)],
      cyclingStatus: cyclingStatuses[Math.floor(Math.random() * cyclingStatuses.length)],
      lastCommandSent: lastCommands[Math.floor(Math.random() * lastCommands.length)],
      connectionText: `tcp://${Math.floor(10 + Math.random() * 90)}.${Math.floor(0 + Math.random() * 255)}.${Math.floor(0 + Math.random() * 255)}.${Math.floor(1 + Math.random() * 254)}:${
        Math.floor(1000 + Math.random() * 9000)
      }`,
    };
  }, []);

  const relayStatusBits = useMemo(() => {
    const relays = ['relay1', 'relay2', 'relay3', 'relay4'];

    return relays.map((relay) => ({
      name: relay,
      active: Math.random() > 0.5,
    }));
  }, []);

  const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ textAlign: 'right', wordBreak: 'break-word' }}>
        {value}
      </Typography>
    </Box>
  );

  const [settings, setSettings] = useState({
    lightsEnabled: true,
    lightsPrimaryHost: '192.168.0.20',
    lightsPrimaryPort: '6000',
    lightsFailoverHost: '192.168.0.21',
    lightsFailoverPort: '6001',
  });

  const [editSettingsModalOpen, setEditSettingsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleEditSettingsClick = () => {
    setEditSettingsModalOpen(true);
  };

  const handleEditSettingsClose = () => {
    setEditSettingsModalOpen(false);
  };

  const handleEditSettingsSave = (newSettings: typeof settings) => {
    setSettings(newSettings);
    showSuccess(t('pages.devices.crossingLights.dashboard.settingsSaved'));
    setEditSettingsModalOpen(false);
  };

  const controlActions = [
    {
      label: t('pages.devices.crossingLights.dashboard.activateLight'),
      tooltip: t('pages.devices.crossingLights.dashboard.activateLightTooltip'),
      onClick: () => undefined,
    },
    {
      label: t('pages.devices.crossingLights.dashboard.cycleLights'),
      tooltip: t('pages.devices.crossingLights.dashboard.cycleLightsTooltip'),
      onClick: () => undefined,
    },
    {
      label: t('pages.devices.crossingLights.dashboard.deactivateLights'),
      tooltip: t('pages.devices.crossingLights.dashboard.deactivateLightsTooltip'),
      onClick: () => undefined,
    },
    {
      label: t('pages.devices.crossingLights.dashboard.deactivateCycling'),
      tooltip: t('pages.devices.crossingLights.dashboard.deactivateCyclingTooltip'),
      onClick: () => undefined,
    },
    {
      label: t('pages.devices.crossingLights.dashboard.getRelays'),
      tooltip: t('pages.devices.crossingLights.dashboard.getRelaysTooltip'),
      onClick: () => undefined,
    },
  ] as const;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="h6">{t('pages.devices.crossingLights.dashboard.title')}</Typography>

      {/* Simple Control Panel */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                {t('pages.devices.crossingLights.dashboard.unitStatus')}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    bgcolor: settings.lightsEnabled ? '#4caf50' : '#e0e0e0',
                  }}
                />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {settings.lightsEnabled ? t('common.on') : t('common.off')}
                </Typography>
                <IconButton
                  onClick={handleEditSettingsClick}
                  size="small"
                  sx={{
                    color: 'grey.500',
                    '&:hover': {
                      backgroundColor: 'grey.100',
                      color: 'primary.main',
                    },
                  }}
                  title={t('common.edit')}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                {t('pages.devices.crossingLights.dashboard.lightMode')}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    bgcolor: lightsTelemetry.cyclingStatus === 'Cycling' ? '#ff9800' : '#e0e0e0',
                  }}
                />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {lightsTelemetry.cyclingStatus === 'Cycling' 
                    ? t('pages.devices.crossingLights.dashboard.cycling') 
                    : t('pages.devices.crossingLights.dashboard.inactive')}
                </Typography>
              </Box>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, sm: 12, md: 6 }}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', md: 'flex-end' }, alignItems: 'center' }}>
              <Button 
                variant="contained" 
                color="error"
                size="small"
                onClick={() => undefined}
              >
                {t('pages.devices.crossingLights.dashboard.activateLights')}
              </Button>
              <Button 
                variant="outlined" 
                color="error"
                size="small"
                onClick={() => undefined}
              >
                {t('pages.devices.crossingLights.dashboard.deactivateLightsShort')}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Advanced Controls - Collapsible Section */}
      <Accordion defaultExpanded={false} variant="outlined">
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {t('pages.devices.crossingLights.dashboard.advancedControl')}
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={1} alignItems="stretch">
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 1, md: 1 } }}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.lightCommands')}</Typography>

            <Stack spacing={1} sx={{ mt: 1 }}>
              {controlActions.map((action) => (
                <Tooltip key={action.label} title={action.tooltip} placement="right">
                  <Button variant="contained" fullWidth onClick={action.onClick}>
                    {action.label}
                  </Button>
                </Tooltip>
              ))}
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 3, md: 2 } }}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.info')}</Typography>

            <Stack spacing={0.5} sx={{ mt: 1 }}>
              <InfoRow label={t('pages.devices.crossingLights.dashboard.lastCommandDate')} value={lightsTelemetry.lastCommandDateText} />
              <InfoRow label={t('pages.devices.crossingLights.dashboard.connectionState')} value={lightsTelemetry.connectionState} />
              <InfoRow label={t('pages.devices.crossingLights.dashboard.status')} value={lightsTelemetry.status} />
              <InfoRow label={t('pages.devices.crossingLights.dashboard.cyclingStatus')} value={lightsTelemetry.cyclingStatus} />
              <InfoRow label={t('pages.devices.crossingLights.dashboard.lastCommand')} value={lightsTelemetry.lastCommandSent} />
              <InfoRow label={t('pages.devices.crossingLights.dashboard.connection')} value={lightsTelemetry.connectionText} />
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 2, md: 3 } }}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle1">{t('pages.devices.crossingLights.dashboard.settings')}</Typography>
              <IconButton
                onClick={handleEditSettingsClick}
                size="small"
                sx={{
                  color: 'grey.500',
                  '&:hover': {
                    backgroundColor: 'grey.100',
                    color: 'primary.main',
                  },
                }}
                title={t('common.edit')}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Box>

            <Stack spacing={0.5}>
              <InfoRow label={t('pages.devices.crossingLights.dashboard.lightsEnabled')} value={settings.lightsEnabled ? t('common.yes') : t('common.no')} />
              <InfoRow label={t('pages.devices.crossingLights.primaryHost')} value={settings.lightsPrimaryHost} />
              <InfoRow label={t('pages.devices.crossingLights.primaryPort')} value={settings.lightsPrimaryPort} />
              <InfoRow label={t('pages.devices.crossingLights.failoverHost')} value={settings.lightsFailoverHost} />
              <InfoRow label={t('pages.devices.crossingLights.failoverPort')} value={settings.lightsFailoverPort} />
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 4, md: 4 } }}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="subtitle1" sx={{ mb: 1.5 }}>{t('pages.devices.crossingLights.dashboard.status')}</Typography>
            
            <Grid container spacing={1}>
              {relayStatusBits.map((bit) => (
                <Grid key={bit.name} size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box
                      sx={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        bgcolor: bit.active ? '#4caf50' : '#e0e0e0',
                        flexShrink: 0,
                      }}
                    />
                    <Typography
                      variant="caption"
                      sx={{
                        color: bit.active ? 'text.primary' : 'text.secondary',
                        fontSize: '0.75rem',
                        lineHeight: 1.2,
                      }}
                    >
                      {bit.name}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>

      <EditCrossingLightsSettingsModal
        open={editSettingsModalOpen}
        onClose={handleEditSettingsClose}
        onSave={handleEditSettingsSave}
        settings={settings}
      />
    </Box>
  );
};
