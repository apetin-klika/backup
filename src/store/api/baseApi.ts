import { createApi, fetchBaseQuery, retry } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { AuthService } from '../../services/authService';
import { envVarsLoader } from '../../utils/env-var-loader';

// Cache for 403 errors to prevent repeated requests
const forbiddenCache = new Set<string>();

// Custom base query that handles auth token refresh and errors
const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const url = typeof args === 'string' ? args : args.url;

  // Check if this URL has previously returned 403 and skip the request
  if (forbiddenCache.has(url)) {
    console.warn(`Skipping request to ${url} - previously returned 403`);
    return {
      error: {
        status: 403,
        data: { message: 'Access forbidden - cached response' },
      } as FetchBaseQueryError,
    };
  }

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

  let result = await baseQuery(args, api, extraOptions);

  // If we get a 403, cache it to prevent future requests
  if (result.error && result.error.status === 403) {
    forbiddenCache.add(url);
    console.warn(`Request to ${url} returned 403 - adding to forbidden cache`);
  }

  // If we get a 401 Unauthorized, the token might be expired or invalid
  // Note: 403 Forbidden means "authenticated but not authorized" - don't clear cache for that
  if (result.error && result.error.status === 401) {
    // Dispatch action to clear cache since the user is no longer authenticated
    api.dispatch({ type: 'auth/clearApiCache' });
  }

  return result;
};

// Create a retry wrapper that doesn't retry 403 errors
const baseQueryWithRetry = retry(
  async (args, api, extraOptions) => {
    const result = await baseQueryWithAuth(args, api, extraOptions);

    // Don't retry 403 and 409 errors
    if (result.error?.status === 403 || result.error?.status === 409) {
      retry.fail(result.error, result.meta)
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
  tagTypes: ['User', 'Profile', 'Device', 'Customer', 'DeviceProfile', 'Tenant', 'Dashboard', 'Telemetry'],
  endpoints: () => ({}),
  keepUnusedDataFor: 300, // Keep data for 5 minutes
  refetchOnFocus: false, // Don't refetch on window focus to reduce unnecessary requests
});
