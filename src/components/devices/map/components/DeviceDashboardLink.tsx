import { Link } from '@mui/material';
import { type MouseEvent, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { createMapNavigationParamString, useMapNavigation } from '../useMapNavigation';
import { openLinkInNewTab } from '../../../../utils/mouseEvent';

interface DeviceDashboardLinkProps {
  deviceType: string;
  deviceId: string;
}

export const DeviceDashboardLink = ({ deviceType, deviceId }: DeviceDashboardLinkProps) => {
  const { t } = useTranslation();
  const { id: dashboardId, deviceId: routeDeviceId } = useParams<{ id: string; deviceId: string }>();
  const { getCurrentMapNavigation } = useMapNavigation({});
  const navigate = useNavigate();

  const linkProps = useMemo(() => {
    switch (deviceType) {
      case 'HWWS':
        return {
          link: `/dashboards/${dashboardId}/devices/${deviceId}`,
          text: t('pages.devices.siren.goToSirenDashboard'),
        };
      case 'LWC':
        return {
          link: `/dashboards/${dashboardId}/devices/${deviceId}`,
          text: t('pages.devices.crossingLights.goToLightsDashboard'),
        };
      default:
        return {
          link: `/dashboards/${dashboardId}/devices/${deviceId}`,
          text: t('pages.dashboards.goToDeviceDashboard'),
        };
    }
  }, [dashboardId, deviceType, deviceId, t]);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!openLinkInNewTab(event)) {
        event.preventDefault();
        const currentNavigation = getCurrentMapNavigation();
        const params = currentNavigation ? createMapNavigationParamString(currentNavigation) : '';
        const linkWithParams = `${linkProps.link}${params}`;
        navigate(linkWithParams);
      }
    },
    [navigate, linkProps.link, getCurrentMapNavigation],
  );

  if (routeDeviceId && deviceId === routeDeviceId) {
    return null;
  }

  return (
    <Link href={linkProps.link} onClick={handleClick} sx={{ cursor: 'pointer', mr: 2 }}>
      {linkProps.text}
    </Link>
  );
};
