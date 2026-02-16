import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { AuthService } from '../../services/authService';
import type { AuthState, LoginCredentials } from '../../types/auth';
import { clearMapNavigation } from '../../components/devices/map/useMapNavigation';

// Initial state
const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  isLoading: true,
  error: null,
  challengeName: null,
  mfaSetupData: null,
};

// Async thunks
export const checkAuth = createAsyncThunk('auth/checkAuth', async (_, { dispatch }) => {
  const isAuth = await AuthService.isAuthenticated();
  if (isAuth) {
    const user = await AuthService.getCurrentUser();
    return user;
  } else {
    // Clear RTK Query cache when user is not authenticated to prevent stale data
    dispatch(clearApiCache());
    return null;
  }
});

export const login = createAsyncThunk('auth/login', async (credentials: LoginCredentials) => {
  const result = await AuthService.login(credentials);
  console.log(`Login result:`, JSON.stringify(result, null, 2));
  return result;
});

export const confirmNewPassword = createAsyncThunk('auth/confirmNewPassword', async (newPassword: string) => {
  const user = await AuthService.confirmNewPassword(newPassword);
  return user;
});

export const forgotPassword = createAsyncThunk('auth/forgotPassword', async (email: string) => {
  await AuthService.forgotPassword(email);
  return email;
});

export const confirmForgotPassword = createAsyncThunk(
  'auth/confirmForgotPassword',
  async ({
    email,
    confirmationCode,
    newPassword,
  }: {
    email: string;
    confirmationCode: string;
    newPassword: string;
  }) => {
    await AuthService.confirmForgotPassword(email, confirmationCode, newPassword);
  },
);

export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
    await AuthService.changePassword(currentPassword, newPassword);
  },
);

export const logout = createAsyncThunk('auth/logout', async () => {
  clearMapNavigation(); // Clear map navigation state on logout
  await AuthService.logout();
});

// MFA thunks
export const setupMFA = createAsyncThunk('auth/setupMFA', async () => {
  const setupData = await AuthService.setupMFA();
  return setupData;
});

export const verifyMFASetup = createAsyncThunk('auth/verifyMFASetup', async (code: string) => {
  await AuthService.verifyMFASetup(code);
});

export const enableMFA = createAsyncThunk('auth/enableMFA', async () => {
  await AuthService.enableMFA();
});

export const disableMFA = createAsyncThunk('auth/disableMFA', async (password: string) => {
  await AuthService.disableMFA(password);
});

export const verifyMFACode = createAsyncThunk('auth/verifyMFACode', async (code: string) => {
  const user = await AuthService.verifyMFACode(code);
  return user;
});

// Auth slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearApiCache: () => {
      // This action will be caught by middleware to clear RTK Query cache
    },
    clearMfaSetupData: (state) => {
      state.mfaSetupData = null;
    },
  },
  extraReducers: (builder) => {
    // Check auth
    builder
      .addCase(checkAuth.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = action.payload !== null;
        state.user = action.payload;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
      });

    // Login
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload.user) {
          state.isAuthenticated = true;
          state.user = action.payload.user;
          state.challengeName = null;
        } else if (action.payload.challengeName) {
          state.challengeName = action.payload.challengeName;
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Login failed';
      });

    // Confirm new password
    builder
      .addCase(confirmNewPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(confirmNewPassword.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
        state.challengeName = null;
      })
      .addCase(confirmNewPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Password confirmation failed';
      });

    // Forgot password
    builder
      .addCase(forgotPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Forgot password failed';
      });

    // Confirm forgot password
    builder
      .addCase(confirmForgotPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(confirmForgotPassword.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(confirmForgotPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Password reset failed';
      });

    // Change password
    builder
      .addCase(changePassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.isLoading = false;
        console.log(`LOG Change password error:`, action.error);
        state.error = action.error.message || 'Password change failed';
      });

    // Logout
    builder
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.challengeName = null;
        state.mfaSetupData = null;
      })
      .addCase(logout.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Logout failed';
      });

    // Setup MFA
    builder
      .addCase(setupMFA.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(setupMFA.fulfilled, (state, action) => {
        state.isLoading = false;
        state.mfaSetupData = action.payload;
      })
      .addCase(setupMFA.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'MFA setup failed';
      });

    // Verify MFA setup
    builder
      .addCase(verifyMFASetup.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyMFASetup.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(verifyMFASetup.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'MFA verification failed';
      });

    // Enable MFA
    builder
      .addCase(enableMFA.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(enableMFA.fulfilled, (state) => {
        state.isLoading = false;
        if (state.user) {
          state.user.mfaEnabled = true;
        }
        state.mfaSetupData = null;
      })
      .addCase(enableMFA.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Enable MFA failed';
      });

    // Disable MFA
    builder
      .addCase(disableMFA.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(disableMFA.fulfilled, (state) => {
        state.isLoading = false;
        if (state.user) {
          state.user.mfaEnabled = false;
        }
      })
      .addCase(disableMFA.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Disable MFA failed';
      });

    // Verify MFA code during login
    builder
      .addCase(verifyMFACode.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyMFACode.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
        state.challengeName = null;
      })
      .addCase(verifyMFACode.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'MFA code verification failed';
      });
  },
});

export const { clearError, clearApiCache, clearMfaSetupData } = authSlice.actions;

export default authSlice.reducer;
