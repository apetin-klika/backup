import { useNotification } from './useNotification';

// Re-export the notification hook for backward compatibility
export const useToast = () => {
  const notification = useNotification();

  return {
    addToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => {
      switch (type) {
        case 'success':
          notification.showSuccess(message);
          break;
        case 'error':
          notification.showError(message);
          break;
        case 'warning':
          notification.showWarning(message);
          break;
        case 'info':
          notification.showInfo(message);
          break;
      }
    },
    removeToast: notification.hideNotification,
  };
};
