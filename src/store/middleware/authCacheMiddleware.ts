import type { Middleware } from '@reduxjs/toolkit';
import { baseApi } from '../api/baseApi';
import { logout, clearApiCache, checkAuth, login, confirmNewPassword } from '../slices/authSlice';
import { wsManager } from '../../services/websocketManager';

/**
 * Middleware that clears RTK Query cache when user logs out or when explicitly requested
 * This prevents data leakage between different users in the same browser session
 */
export const authCacheMiddleware: Middleware = (store) => (next) => (action) => {
  const prevState = store.getState() as any;
  const prevUserId = prevState.auth.user?.id;

  // Process the action first
  const result = next(action);

  // Check if this is a logout fulfilled action, explicit cache clear action, or checkAuth rejected
  if (logout.fulfilled.match(action) || clearApiCache.match(action) || checkAuth.rejected.match(action)) {
    // Clear the entire RTK Query cache to prevent data leakage
    store.dispatch(baseApi.util.resetApiState());
    // Disconnect WebSocket to prevent stale connections
    wsManager.disconnect();
  }

  // Check if a different user has logged in or confirmed new password
  if (
    login.fulfilled.match(action) ||
    checkAuth.fulfilled.match(action) ||
    confirmNewPassword.fulfilled.match(action)
  ) {
    const currentState = store.getState() as any;
    const currentUserId = currentState.auth.user?.id;

    // If user changed (new login with different user), clear the cache
    if (prevUserId && currentUserId && prevUserId !== currentUserId) {
      store.dispatch(baseApi.util.resetApiState());
    }

    // Also clear cache for new password confirmation to ensure fresh data
    if (confirmNewPassword.fulfilled.match(action)) {
      store.dispatch(baseApi.util.resetApiState());
    }
  }

  return result;
};
