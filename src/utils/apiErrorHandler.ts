import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { TFunction } from 'i18next';

// Interface for structured API error responses
interface ApiErrorResponse {
  message: string;
  errorCode?: string;
  relatedData?: Record<string, unknown>;
}

/**
 * Checks if the error is a structured API error with error codes
 */
function isApiErrorResponse(error: unknown): error is ApiErrorResponse {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as ApiErrorResponse).message === 'string'
  );
}

/**
 * Handles tenant-specific error codes with proper i18n translations
 */
function handleTenantErrorCode(errorCode: string, relatedData: Record<string, unknown> | undefined, t: TFunction): string {
  switch (errorCode) {
    case 'TENANT_HAS_DEPENDENCIES':
      const customers = relatedData?.customers;
      const devices = relatedData?.devices;
      
      if (typeof customers === 'number' && typeof devices === 'number') {
        return t('api.tenant.hasDependencies', {
          customers,
          devices,
        });
      }
      // Fallback if relatedData is malformed
      return t('api.tenant.hasDependenciesGeneric');

    case 'TENANT_TITLE_EXISTS':
      return t('api.tenant.titleExists');

    case 'TITLE_REQUIRED':
      return t('api.tenant.titleRequired');

    case 'TENANT_NOT_FOUND':
      return t('api.tenant.notFound');

    default:
      // For unknown tenant error codes, return the original message with error code
      return t('api.generic.withCode', { 
        message: relatedData?.message || t('api.tenant.unknown'),
        errorCode 
      });
  }
}

/**
 * Handles device-specific error codes with proper i18n translations
 */
function handleDeviceErrorCode(errorCode: string, _relatedData: Record<string, unknown> | undefined, t: TFunction): string {
  switch (errorCode) {
    case 'DEVICE_HAS_DEPENDENCIES':
      return t('api.device.hasDependencies');

    case 'DEVICE_NOT_FOUND':
      return t('api.device.notFound');

    default:
      return t('api.device.unknown', { errorCode });
  }
}

function handleDeviceProfileErrorCode(errorCode: string, relatedData: Record<string, unknown> | undefined, t: TFunction): string {
  switch (errorCode) {
    case 'DEVICE_PROFILE_HAS_DEPENDENCIES':
      const devices = relatedData?.devices;

      if (typeof devices === 'number') {
        return t('api.deviceProfile.hasDependencies', { devices });
      };

      // Fallback if relatedData is malformed
      return t('api.deviceProfile.hasDependenciesGeneric');
    default:
      return t('api.deviceProfile.unknown');
  }
}

/**
 * Handles customer-specific error codes with proper i18n translations
 */
function handleCustomerErrorCode(errorCode: string, relatedData: Record<string, unknown> | undefined, t: TFunction): string {
  switch (errorCode) {
    case 'CUSTOMER_HAS_DEPENDENCIES':
      const devices = relatedData?.devices;
      const users = relatedData?.users;
      
      if (typeof devices === 'number' && typeof users === 'number') {
        return t('api.customer.hasDependencies', {
          devices,
          users,
        });
      }
      // Fallback if relatedData is malformed
      return t('api.customer.hasDependenciesGeneric');

    case 'CUSTOMER_TITLE_EXISTS':
      return t('api.customer.titleExists');

    case 'TITLE_REQUIRED':
      return t('api.customer.titleRequired');

    case 'CUSTOMER_NOT_FOUND':
      return t('api.customer.notFound');

    default:
      return t('api.customer.unknown', { errorCode });
  }
}

/**
 * Handles site-specific error codes with proper i18n translations
 */
function handleSiteErrorCode(errorCode: string, message: string | undefined, t: TFunction): string {
  // Check message content for specific errors since errorCode might be generic
  if (message?.toLowerCase().includes('name already exists')) {
    return t('api.site.nameExists');
  }

  switch (errorCode) {
    case 'SITE_NOT_FOUND':
      return t('api.site.notFound');

    case 'SITE_NAME_EXISTS':
      return t('api.site.nameExists');

    case 'NAME_REQUIRED':
      return t('api.site.nameRequired');

    default:
      return t('api.site.unknown');
  }
}

/**
 * Main error handler that processes API errors and returns user-friendly messages
 * 
 * @param error - RTK Query error object
 * @param t - i18next translation function
 * @param context - Optional context for more specific error handling (e.g., 'tenant', 'device', 'customer')
 * @returns User-friendly error message string
 */
export function handleApiError(
  error: FetchBaseQueryError | undefined,
  t: TFunction,
  context?: string
): string {
  // Handle no error case
  if (!error) {
    return t('api.generic.unexpected');
  }

  // Handle network/connection errors
  if (!error.data) {
    if (error.status === 'FETCH_ERROR') {
      return t('api.generic.network');
    }
    if (error.status === 'TIMEOUT_ERROR') {
      return t('api.generic.timeout');
    }
    return t('api.generic.connection');
  }

  // Handle HTTP status codes
  if (typeof error.status === 'number') {
    switch (error.status) {
      case 401:
        return t('api.generic.unauthorized');
      case 403:
        return t('api.generic.forbidden');
      case 404:
        return t('api.generic.notFound');
      case 500:
        return t('api.generic.serverError');
    }
  }

  // Try to extract structured error data
  if (isApiErrorResponse(error.data)) {
    const { message, errorCode, relatedData } = error.data;

    // If there's an error code, handle it based on context
    if (errorCode) {
      // Determine context from error code if not provided
      const contextFromCode =
        context ||
        (errorCode.includes('TENANT')
          ? 'tenant'
          : errorCode.includes('DEVICE_PROFILE')
          ? 'deviceProfile'
          : errorCode.includes('DEVICE')
          ? 'device'
          : errorCode.includes('CUSTOMER')
          ? 'customer'
          : errorCode.includes('SITE')
          ? 'site'
          : '');

      switch (contextFromCode) {
        case 'tenant':
          return handleTenantErrorCode(errorCode, relatedData, t);
        case 'device':
          return handleDeviceErrorCode(errorCode, relatedData, t);
        case 'deviceProfile':
          return handleDeviceProfileErrorCode(errorCode, relatedData, t);
        case 'customer':
          return handleCustomerErrorCode(errorCode, relatedData, t);
        case 'site':
          return handleSiteErrorCode(errorCode, message, t);
        default:
          // Generic error code handling
          return t('api.generic.withCode', { message, errorCode });
      }
    }

    // Return the message from the API if no error code
    return message || t('api.generic.unexpected');
  }

  // Fallback for unstructured errors
  return t('api.generic.unexpected');
}

/**
 * Checks if the given error object contains validation errors related to 'profileData' field
 */
export function hasProfileDataJsonValidationError(anyError: any) {
  // TODO: Write sane parser of complex server validation errors
  return (
    anyError && anyError.data &&
    Array.isArray(anyError.data.errors) &&
    anyError.data.errors.length > 0 &&
    typeof anyError.data.errors[0] === 'object' &&
    Array.isArray(anyError.data.errors[0].path) &&
    anyError.data.errors[0].path.includes('profileData')
  );
}

/**
 * Convenience function specifically for tenant operations
 */
export function handleTenantApiError(error: FetchBaseQueryError | undefined, t: TFunction): string {
  return handleApiError(error, t, 'tenant');
}

/**
 * Convenience function specifically for device operations
 */
export function handleDeviceApiError(error: FetchBaseQueryError | undefined, t: TFunction): string {
  return handleApiError(error, t, 'device');
}

/**
 * Convenience function specifically for customer operations
 */
export function handleCustomerApiError(error: FetchBaseQueryError | undefined, t: TFunction): string {
  return handleApiError(error, t, 'customer');
}