import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import type { TypedUseSelectorHook } from 'react-redux';
import authReducer from './slices/authSlice';
import notificationReducer from './slices/notificationSlice';
import tenantsReducer from './slices/tenantsSlice';
import customersReducer from './slices/customersSlice';
import { baseApi } from './api/baseApi';
import { authCacheMiddleware } from './middleware/authCacheMiddleware';

const store = configureStore({
  reducer: {
    auth: authReducer,
    notification: notificationReducer,
    tenants: tenantsReducer, // TODO: Remove after connecting to real API
    customers: customersReducer, // TODO: Remove after connecting to real API
    // Add the API reducer
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [],
      },
    })
      .concat(baseApi.middleware)
      // Auth cache middleware to clear RTK Query cache on logout
      .concat(authCacheMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed hooks
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

export default store;
