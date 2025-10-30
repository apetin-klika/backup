import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import {
  checkAuth,
  login as loginAction,
  confirmNewPassword as confirmNewPasswordAction,
  forgotPassword as forgotPasswordAction,
  confirmForgotPassword as confirmForgotPasswordAction,
  changePassword as changePasswordAction,
  logout as logoutAction,
  clearError,
  clearApiCache,
  setupMFA as setupMFAAction,
  verifyMFASetup as verifyMFASetupAction,
  enableMFA as enableMFAAction,
  disableMFA as disableMFAAction,
  verifyMFACode as verifyMFACodeAction,
  clearMfaSetupData,
} from '../store/slices/authSlice';
import type { LoginCredentials } from '../types/auth';

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const authState = useAppSelector((state) => state.auth);

  const initializeAuth = useCallback(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      return dispatch(loginAction(credentials)).unwrap();
    },
    [dispatch],
  );

  const confirmNewPassword = useCallback(
    async (newPassword: string) => {
      return dispatch(confirmNewPasswordAction(newPassword)).unwrap();
    },
    [dispatch],
  );

  const forgotPassword = useCallback(
    async (email: string) => {
      return dispatch(forgotPasswordAction(email)).unwrap();
    },
    [dispatch],
  );

  const confirmForgotPassword = useCallback(
    async (email: string, confirmationCode: string, newPassword: string) => {
      return dispatch(
        confirmForgotPasswordAction({
          email,
          confirmationCode,
          newPassword,
        }),
      ).unwrap();
    },
    [dispatch],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      return dispatch(changePasswordAction({ currentPassword, newPassword })).unwrap();
    },
    [dispatch],
  );

  const logout = useCallback(async () => {
    return dispatch(logoutAction()).unwrap();
  }, [dispatch]);

  const handleClearError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  const handleClearApiCache = useCallback(() => {
    dispatch(clearApiCache());
  }, [dispatch]);

  const setupMFA = useCallback(async () => {
    return dispatch(setupMFAAction()).unwrap();
  }, [dispatch]);

  const verifyMFASetup = useCallback(
    async (code: string) => {
      return dispatch(verifyMFASetupAction(code)).unwrap();
    },
    [dispatch],
  );

  const enableMFA = useCallback(async () => {
    return dispatch(enableMFAAction()).unwrap();
  }, [dispatch]);

  const disableMFA = useCallback(
    async (password: string) => {
      return dispatch(disableMFAAction(password)).unwrap();
    },
    [dispatch],
  );

  const verifyMFACode = useCallback(
    async (code: string) => {
      return dispatch(verifyMFACodeAction(code)).unwrap();
    },
    [dispatch],
  );

  const handleClearMfaSetupData = useCallback(() => {
    dispatch(clearMfaSetupData());
  }, [dispatch]);

  return {
    ...authState,
    initializeAuth,
    login,
    confirmNewPassword,
    forgotPassword,
    confirmForgotPassword,
    changePassword,
    logout,
    clearError: handleClearError,
    clearApiCache: handleClearApiCache,
    setupMFA,
    verifyMFASetup,
    enableMFA,
    disableMFA,
    verifyMFACode,
    clearMfaSetupData: handleClearMfaSetupData,
  };
};
