import React from 'react';
import { Alert, Box, Link } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../store';
// import { useGetUnacknowledgedAlarmsStatusQuery } from '../../store/api';
import { useGetAlarmsQuery } from '../../store/api';
import { useWsConnected } from '../../hooks/useWsConnected';
import { useRole } from '../../hooks/useRole';

// const WS_CONNECTED_POLLING_INTERVAL = 5 * 60 * 1000;
const REST_ONLY_POLLING_INTERVAL = 3 * 60 * 1000;

export const GlobalAlarmBanner: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const wsConnected = useWsConnected();
  const { role } = useRole();

  const {
    data: unacknowledgedAlarms,
    isLoading: isAlarmStatusLoading,
    isError: isAlarmStatusError,
    // TODO rework after ITMR-573 implementation - BE endpoint + websocket
  // } = useGetUnacknowledgedAlarmsStatusQuery(undefined, {
  } = useGetAlarmsQuery({
    page: 1,
    limit: 1,
    statusList: ['UNACK'],
  }, {
    skip: !isAuthenticated || !role || role === 'SYS_ADMIN',
    // pollingInterval: wsConnected ? WS_CONNECTED_POLLING_INTERVAL : REST_ONLY_POLLING_INTERVAL,
    // until ITMR-573 is implemented, we will keep the polling interval the same
    pollingInterval: wsConnected ? REST_ONLY_POLLING_INTERVAL : REST_ONLY_POLLING_INTERVAL,
  });

  const searchParams = new URLSearchParams(location.search);
  const statusList = (searchParams.get('statusList') || '').split(',').map((status) => status.trim().toUpperCase());
  const isOnUnacknowledgedAlarmsPage = location.pathname === '/alarms' && statusList.includes('UNACK');

  if (!isAuthenticated || isAlarmStatusLoading || isAlarmStatusError || !unacknowledgedAlarms?.alarms.length || isOnUnacknowledgedAlarmsPage) {
    return null;
  }

  return (
    <Box sx={{ px: 3, pt: 2 }}>
      <Alert severity="error" variant="filled">
        {t('common.globalAlarmBanner.message')}{' '}
        <Link component={RouterLink} to="/alarms?statusList=UNACK" color="inherit" underline="always" sx={{ fontWeight: 600 }}>
          {t('common.globalAlarmBanner.link')}
        </Link>
      </Alert>
    </Box>
  );
};
