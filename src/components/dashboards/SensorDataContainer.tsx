import { Box, Tabs, Tab, CircularProgress, Typography } from '@mui/material';
import { SensorData } from './SensorData';
import { CommandForm } from './CommandForm/CommandForm';
import { DeviceSettingsForm } from './DeviceSettingsForm';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRoleUtils } from '../../hooks/useRole';
import { TabPanel } from '../common';

interface SensorDataContainerProps {
  snapshot?: DeviceSnapshot;
  loading?: boolean;
  deviceType: string | null;
}

export const SensorDataContainer: React.FC<SensorDataContainerProps> = ({ snapshot, loading, deviceType }) => {
  const { t } = useTranslation();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();
  const [value, setValue] = useState(0);

  const canAccessCommands = (isTenantAdmin() || isCustomerManager()) && deviceType !== 'ALERT2';
  const canAccessSettings = isTenantAdmin() || isCustomerManager();

  const handleTabChange = useCallback((_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  }, []);

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={value} onChange={handleTabChange}>
          <Tab label={t('pages.dashboards.data')} value={0} />
          {canAccessCommands && <Tab label={t('pages.dashboards.commands')} value={1} />}
          {canAccessSettings && <Tab label={t('pages.dashboards.settings')} value={2} />}
        </Tabs>
      </Box>
      <TabPanel value={value} index={0}>
        {loading ? (
          <CircularProgress />
        ) : snapshot ? (
          <SensorData snapshot={snapshot} />
        ) : (
          <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
        )}
      </TabPanel>
      {canAccessCommands && (
        <TabPanel value={value} index={1}>
          {loading ? (
            <CircularProgress />
          ) : snapshot ? (
            <CommandForm
              deviceId={snapshot.id}
              snapshot={snapshot}
              onCommandSent={() => {
                console.log('Command sent successfully');
              }}
            />
          ) : (
            <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
          )}
        </TabPanel>
      )}
      {canAccessSettings && (
        <TabPanel value={value} index={2}>
          {loading ? (
            <CircularProgress />
          ) : snapshot ? (
            <DeviceSettingsForm deviceId={snapshot.id} snapshot={snapshot} deviceType={deviceType} />
          ) : (
            <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
          )}
        </TabPanel>
      )}
    </Box>
  );
};
