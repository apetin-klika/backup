import { useCallback } from 'react';
import { useAppDispatch } from '../store';
import {
  showSuccess,
  showError,
  showWarning,
  showInfo,
  hideNotification,
  hideAllNotifications,
} from '../store/slices/notificationSlice';
import type { OptionsObject } from 'notistack';

interface NotificationOptions extends OptionsObject {
  persist?: boolean;
  autoHideDuration?: number;
}

export const useNotification = () => {
  const dispatch = useAppDispatch();

  const showSuccessNotification = useCallback(
    (message: string, options?: NotificationOptions) => {
      dispatch(showSuccess(options ? { message, options } : message));
    },
    [dispatch],
  );

  const showErrorNotification = useCallback(
    (message: string, options?: NotificationOptions) => {
      dispatch(showError(options ? { message, options } : message));
    },
    [dispatch],
  );

  const showWarningNotification = useCallback(
    (message: string, options?: NotificationOptions) => {
      dispatch(showWarning(options ? { message, options } : message));
    },
    [dispatch],
  );

  const showInfoNotification = useCallback(
    (message: string, options?: NotificationOptions) => {
      dispatch(showInfo(options ? { message, options } : message));
    },
    [dispatch],
  );

  const hideNotificationById = useCallback(
    (id: string | number) => {
      dispatch(hideNotification(id));
    },
    [dispatch],
  );

  const hideAllNotificationsAction = useCallback(() => {
    dispatch(hideAllNotifications());
  }, [dispatch]);

  return {
    showSuccess: showSuccessNotification,
    showError: showErrorNotification,
    showWarning: showWarningNotification,
    showInfo: showInfoNotification,
    hideNotification: hideNotificationById,
    hideAllNotifications: hideAllNotificationsAction,
  };
};
