import { useCallback, useEffect, useState } from 'react';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useParams, useSearchParams } from 'react-router-dom';
import { useGetDashboardByIdQuery } from '../store/api/dashboardsApi';
import { useGetDeviceSnapshot } from '../store/api/telemetryApi';
import { useGetDeviceByIdQuery } from '../store/api/devicesApi';
import type { Dashboard, Device } from '../types';
import type { DeviceSnapshot } from '../components/devices/map/utils';
import { SirenDashboardPage } from './SirenDashboardPage';
import { CrossingLightsDashboardPage } from './CrossingLightsDashboardPage';
import { DeviceDashboardPage } from './DeviceDashboardPage';
import type { DeviceType } from '../types/device';
import { useWsConnected } from '../hooks/useWsConnected';

export interface BaseDeviceDashboardPageProps {
  device: Device;
  dashboard?: Dashboard;
  deviceSnapshot?: DeviceSnapshot;
  isDeviceLoading: boolean;
  isTelemetryLoading: boolean;
  updatePollingInterval: (newInterval: number) => void;
}

const dashboardPageComponentMap = (deviceType?: DeviceType) => {
  switch (deviceType) {
    case 'HWWS':
      return SirenDashboardPage;
    case 'LWC':
      return CrossingLightsDashboardPage;
    default:
      return DeviceDashboardPage;
  }
};

const REST_ONLY_POLLING_INTERVAL = 4000;
const WS_CONNECTED_POLLING_INTERVAL = 5 * 60 * 1000; // 5 minutes

export const BaseDeviceDashboardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();

  const wsConnected = useWsConnected();
  const [pollingInterval, setPollingInterval] = useState(
    wsConnected ? WS_CONNECTED_POLLING_INTERVAL : REST_ONLY_POLLING_INTERVAL,
  );

  // Adjust base polling interval when WS connection status changes
  useEffect(() => {
    setPollingInterval(wsConnected ? WS_CONNECTED_POLLING_INTERVAL : REST_ONLY_POLLING_INTERVAL);
  }, [wsConnected]);

  const { data: dashboard } = useGetDashboardByIdQuery(dashboardId!);

  const { data: device, isLoading: isDeviceLoading } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const { data: deviceSnapshot, isLoading: isTelemetryLoading } = useGetDeviceSnapshot(
    deviceId,
    undefined,
    pollingInterval,
  );

  const adjustPollingInterval = useCallback((newInterval: number) => {
    setPollingInterval(newInterval);
  }, []);

  useEffect(() => {
    if (dashboard && dashboardId && breadcrumbContext) {
      let params: Record<string, string> | undefined = undefined;
      if (searchParams.get('zoom') && searchParams.get('lat') && searchParams.get('lng')) {
        params = {
          zoom: searchParams.get('zoom') as string,
          lat: searchParams.get('lat') as string,
          lng: searchParams.get('lng') as string,
        };
      }

      breadcrumbContext.setEntity({
        id: dashboardId,
        name: dashboard.title,
        type: 'dashboard',
        params,
      });
    }

    return () => {
      if (dashboardId && breadcrumbContext) {
        breadcrumbContext.removeEntity(dashboardId);
      }
    };
  }, [dashboard, dashboardId, searchParams]);

  useEffect(() => {
    if (deviceSnapshot && deviceId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: deviceId,
        name: deviceSnapshot.label || deviceSnapshot.name,
        type: 'device',
      });
    }

    return () => {
      if (deviceId && breadcrumbContext) {
        breadcrumbContext.removeEntity(deviceId);
      }
    };
  }, [deviceSnapshot, deviceId]);

  if (!device) {
    return null;
  }

  const DashboardPageComponent = dashboardPageComponentMap(device.type as DeviceType);

  return (
    <DashboardPageComponent
      device={device}
      dashboard={dashboard}
      deviceSnapshot={deviceSnapshot}
      isDeviceLoading={isDeviceLoading}
      isTelemetryLoading={isTelemetryLoading}
      updatePollingInterval={adjustPollingInterval}
    />
  );
};
