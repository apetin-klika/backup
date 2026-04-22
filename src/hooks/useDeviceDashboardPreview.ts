import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useNotification } from './useNotification';
import { useGetDeviceDashboardsQuery } from '../store/api';
import type { DashboardPreview } from '../types/dashboard';

interface UseDeviceDashboardPreviewResult {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  isError: boolean;
  dashboards: DashboardPreview[];
  onSelectDashboard: (dashboardId: string) => void;
  openForDevice: (deviceId: string) => void;
}

export const useDeviceDashboardPreview = (): UseDeviceDashboardPreviewResult => {
  const { t } = useTranslation();
  const { showError } = useNotification();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const {
    data: deviceDashboards,
    isFetching: loading,
    isError,
  } = useGetDeviceDashboardsQuery(selectedDeviceId ?? '', {
    skip: !open || !selectedDeviceId,
  });

  useEffect(() => {
    if (open && !loading && isError) {
      showError(t('common.dashboardLoadError'));
    }
  }, [open, loading, isError, showError, t]);

  const onClose = useCallback(() => {
    setOpen(false);
    setSelectedDeviceId(null);
  }, []);

  const openForDevice = useCallback((deviceId: string) => {
    setSelectedDeviceId(deviceId);
    setOpen(true);
  }, []);

  const onSelectDashboard = useCallback(
    (dashboardId: string) => {
      if (!selectedDeviceId) {
        return;
      }

      navigate(`/dashboards/${dashboardId}/devices/${selectedDeviceId}`);
      onClose();
    },
    [navigate, onClose, selectedDeviceId],
  );

  return {
    open,
    onClose,
    loading,
    isError,
    dashboards: deviceDashboards ?? [],
    onSelectDashboard,
    openForDevice,
  };
};