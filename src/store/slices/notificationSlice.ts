import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { enqueueSnackbar, closeSnackbar } from 'notistack';
import type { OptionsObject } from 'notistack';

export interface NotificationState {
  // We'll keep this simple since notistack handles most of the state
  isInitialized: boolean;
}

interface NotificationPayload {
  message: string;
  options?: OptionsObject;
}

const initialState: NotificationState = {
  isInitialized: false,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    initialize: (state) => {
      state.isInitialized = true;
    },
    showSuccess: (_, action: PayloadAction<string | NotificationPayload>) => {
      const payload = typeof action.payload === 'string' 
        ? { message: action.payload, options: {} }
        : action.payload;
      
      enqueueSnackbar(payload.message, { 
        variant: 'success',
        autoHideDuration: 6000,
        ...payload.options
      });
    },
    showError: (_, action: PayloadAction<string | NotificationPayload>) => {
      const payload = typeof action.payload === 'string' 
        ? { message: action.payload, options: {} }
        : action.payload;
      
      enqueueSnackbar(payload.message, { 
        variant: 'error',
        persist: true, // Error messages persist until manually closed
        ...payload.options
      });
    },
    showWarning: (_, action: PayloadAction<string | NotificationPayload>) => {
      const payload = typeof action.payload === 'string' 
        ? { message: action.payload, options: {} }
        : action.payload;
      
      enqueueSnackbar(payload.message, { 
        variant: 'warning',
        autoHideDuration: 8000,
        ...payload.options
      });
    },
    showInfo: (_, action: PayloadAction<string | NotificationPayload>) => {
      const payload = typeof action.payload === 'string' 
        ? { message: action.payload, options: {} }
        : action.payload;
      
      enqueueSnackbar(payload.message, { 
        variant: 'info',
        autoHideDuration: 6000,
        ...payload.options
      });
    },
    hideNotification: (_, action: PayloadAction<string | number>) => {
      closeSnackbar(action.payload);
    },
    hideAllNotifications: () => {
      closeSnackbar();
    },
  },
});

export const {
  initialize,
  showSuccess,
  showError,
  showWarning,
  showInfo,
  hideNotification,
  hideAllNotifications,
} = notificationSlice.actions;

export default notificationSlice.reducer;
