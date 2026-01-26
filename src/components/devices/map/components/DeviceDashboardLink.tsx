import { Link } from '@mui/material';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';

interface DeviceDashboardLinkProps {
  deviceType: string;
  deviceId: string;
}

export const DeviceDashboardLink = ({ deviceType, deviceId }: DeviceDashboardLinkProps) => {
  const { t } = useTranslation();
  const { id: dashboardId, deviceId: routeDeviceId } = useParams<{ id: string; deviceId: string }>();
  const navigate = useNavigate();

  const linkProps = useMemo(() => {
    switch (deviceType) {
      case 'HWWS':
        return {
          link: `/dashboards/${dashboardId}/devices/${deviceId}/siren`,
          text: t('pages.devices.siren.goToSirenDashboard'),
        };
      case 'LWC':
        return {
          link: `/dashboards/${dashboardId}/devices/${deviceId}/crossing-lights`,
          text: t('pages.devices.crossingLights.goToLightsDashboard'),
        };
      default:
        return {
          link: `/dashboards/${dashboardId}/devices/${deviceId}`,
          text: t('pages.dashboards.goToDeviceDashboard'),
        };
    }
  }, [dashboardId, deviceType, deviceId, t]);

  if (routeDeviceId && deviceId === routeDeviceId) {
    return null;
  }

  return (
    <Link onClick={() => navigate(linkProps.link)} sx={{ cursor: 'pointer', mr: 2 }}>
      {linkProps.text}
    </Link>
  );
};
