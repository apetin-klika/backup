import { createApi, fetchBaseQuery, retry } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { AuthService } from '../../services/authService';
import { envVarsLoader } from '../../utils/env-var-loader';
import { clearApiCache, logout } from '../slices/authSlice';
import { showError } from '../slices/notificationSlice';
import { ErrorTranslation } from '../../utils/errorTranslation';

// Custom base query that handles auth token refresh and errors
const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const baseQuery = fetchBaseQuery({
    baseUrl: envVarsLoader().apiEndpoint,
    prepareHeaders: async (headers) => {
      try {
        // Get authentication session
        const session = await AuthService.getSession();
        const accessToken = session.tokens?.idToken?.toString();

        if (accessToken) {
          headers.set('Authorization', `Bearer ${accessToken}`);
        }
      } catch (error) {
        // If we can't get a token, continue without it
        console.warn('Failed to get auth token for API request:', error);
      }

      headers.set('Content-Type', 'application/json');
      return headers;
    },
  });

  const result = await baseQuery(args, api, extraOptions);

  // If we get a 401 Unauthorized, the token might be expired or invalid
  // Note: 403 Forbidden means "authenticated but not authorized" - don't clear cache for that
  if (result.error && result.error.status === 401) {
    api.dispatch(clearApiCache());

    const unauthorizedError = ErrorTranslation.createError('api.generic.unauthorized');
    api.dispatch(showError({ message: unauthorizedError.message }));

    api.dispatch(logout());
  }

  return result;
};

// Create a retry wrapper that doesn't retry 403 errors
const baseQueryWithRetry = retry(
  async (args, api, extraOptions) => {
    const result = await baseQueryWithAuth(args, api, extraOptions);

    if (result.error?.status === 404) {
      window?.location.replace('/not-found');
    }

    if (result.error?.status === 403) {
      const forbiddenError = ErrorTranslation.createError('api.generic.forbidden');
      api.dispatch(showError({ message: forbiddenError.message }));
    }

    // Don't retry 403, 400 and 409 errors
    if (result.error?.status === 403 || result.error?.status === 400 || result.error?.status === 409) {
      retry.fail(result.error, result.meta);
    }

    return result;
  },
  {
    maxRetries: 3,
  },
);

// Define the base API slice
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithRetry, // Use the retry wrapper
  tagTypes: [
    'User',
    'Profile',
    'Device',
    'Customer',
    'DeviceProfile',
    'Tenant',
    'Dashboard',
    'Telemetry',
    'AuditLog',
    'DeviceCommand',
    'Alarm',
    'DeviceAttributes',
    'ExportJob',
    'LatestDeviceTelemetry', // Used by polling latest telemetry for sensor data display
    'DeviceTimeseries', // Used by chart timeseries queries with date ranges
    'Site',
  ],
  endpoints: () => ({}),
  keepUnusedDataFor: 300, // Keep data for 5 minutes
  refetchOnFocus: false, // Don't refetch on window focus to reduce unnecessary requests
});
