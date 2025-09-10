import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { useNotification } from './useNotification';
import { handleApiError } from '../utils/apiErrorHandler';

/**
 * Custom hook that combines API error handling with notification system
 * Automatically shows appropriate error messages via notifications
 */
export const useApiErrorNotification = (context?: string) => {
  const { t } = useTranslation();
  const { showError } = useNotification();

  const handleError = useCallback(
    (error: FetchBaseQueryError | unknown, fallbackMessage?: string) => {
      let errorMessage: string;
      
      try {
        errorMessage = handleApiError(error as FetchBaseQueryError, t, context);
      } catch (e) {
        // Fallback to provided message or generic error
        errorMessage = fallbackMessage || t('errors.api.generic.unexpected');
      }
      
      showError(errorMessage);
    },
    [t, showError, context]
  );

  return {
    handleError,
  };
};