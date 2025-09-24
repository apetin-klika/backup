import { Box, Tabs, Tab, CircularProgress, Typography } from '@mui/material';
import { SensorData } from './SensorData';
import { CommandForm } from './CommandForm';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div role="tabpanel" hidden={value !== index} id={`tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ p: 1, minHeight: '400px' }}>{children}</Box>}
    </div>
  );
}

interface SensorDataContainerProps {
  snapshot?: DeviceSnapshot;
  loading?: boolean;
}

export const SensorDataContainer: React.FC<SensorDataContainerProps> = ({ snapshot, loading }) => {
  const { t } = useTranslation();
  const [value, setValue] = useState(0);

  const handleTabChange = useCallback((_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  }, []);

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={value} onChange={handleTabChange}>
          <Tab label={t('pages.dashboards.data')} />
          <Tab label={t('pages.dashboards.settings')} />
        </Tabs>
      </Box>
      <CustomTabPanel value={value} index={0}>
        {loading ? (
          <CircularProgress />
        ) : snapshot ? (
          <SensorData snapshot={snapshot} />
        ) : (
          <Typography color="error">{t('pages.dashboards.noTelemetryData')}</Typography>
        )}
      </CustomTabPanel>
      <CustomTabPanel value={value} index={1}>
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
      </CustomTabPanel>
    </Box>
  );
};
