export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ForgotPasswordCredentials {
  email: string;
}

export interface ResetPasswordCredentials {
  email: string;
  confirmationCode: string;
  newPassword: string;
}

// User roles matching backend types
export type UserRole = 'SYS_ADMIN' | 'TENANT_ADMIN' | 'CUSTOMER_MANAGER' | 'CUSTOMER_USER';

export interface MfaSetupData {
  secret: string;
  qrCodeUrl: string;
}

export interface AuthUser {
  id: string;
  email: string;
  sub?: string;
  cognitoUsername?: string;
  role?: UserRole;
  tenantId?: string;
  customerId?: string;
  mfaEnabled?: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
  challengeName: string | null;
  mfaSetupData: MfaSetupData | null;
}

export interface CognitoConfig {
  region: string;
  userPoolId: string;
  userPoolWebClientId: string;
}

// Auth context type
export interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  confirmNewPassword: (newPassword: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  confirmForgotPassword: (confirmationCode: string, newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  openForgotPasswordModal: () => void;
  closeForgotPasswordModal: () => void;
  setForgotPasswordStep: (step: number) => void;
  setForgotPasswordEmail: (email: string) => void;
  // MFA methods
  setupMFA: () => Promise<MfaSetupData>;
  verifyMFASetup: (code: string) => Promise<void>;
  enableMFA: () => Promise<void>;
  disableMFA: (password: string) => Promise<void>;
  verifyMFACode: (code: string) => Promise<void>;
}
