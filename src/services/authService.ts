/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  signIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  confirmSignIn,
  resetPassword,
  confirmResetPassword,
  updatePassword,
  setUpTOTP,
  verifyTOTPSetup,
  updateMFAPreference,
  fetchMFAPreference,
} from '@aws-amplify/auth';
import { jwtDecode } from 'jwt-decode';
import type { LoginCredentials, AuthUser, MfaSetupData } from '../types/auth';
import { ErrorTranslation } from '../utils/errorTranslation';

export class AuthService {
  /**
   * Sign in with email and password
   */
  static async login(credentials: LoginCredentials): Promise<{ user?: AuthUser; challengeName?: string }> {
    try {
      const result = await signIn({
        username: credentials.email,
        password: credentials.password,
      });

      if (result.isSignedIn) {
        const user = await this.getCurrentUser();
        return { user };
      }

      // Handle authentication challenges
      if (!result.nextStep) {
        throw ErrorTranslation.createError('auth.errors.login.missingAuthStep');
      }

      switch (result.nextStep.signInStep) {
        case 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED':
          return {
            challengeName: 'NEW_PASSWORD_REQUIRED',
          };
        case 'CONFIRM_SIGN_IN_WITH_TOTP_CODE':
          return {
            challengeName: 'SOFTWARE_TOKEN_MFA',
          };
        case `RESET_PASSWORD`:
          return {
            challengeName: 'RESET_PASSWORD',
          };
        default:
          throw ErrorTranslation.createError(
            'auth.errors.login.unhandledChallenge' + ` ${JSON.stringify({ challenge: result.nextStep.signInStep })}`,
          );
      }
    } catch (error: any) {
      if (error.name === 'UserNotFoundException') {
        throw ErrorTranslation.createError('auth.errors.login.userNotFound');
      }

      if (error.name === 'NotAuthorizedException') {
        throw ErrorTranslation.createError('auth.errors.login.incorrectPassword');
      }

      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }

      // Generic error
      throw new Error(ErrorTranslation.t('auth.errors.login.loginFailed'));
    }
  }

  /**
   * Complete new password required challenge
   */
  static async confirmNewPassword(newPassword: string): Promise<AuthUser> {
    try {
      const result = await confirmSignIn({
        challengeResponse: newPassword,
      });

      if (result.isSignedIn) {
        return await this.getCurrentUser();
      }

      throw ErrorTranslation.createError('auth.errors.passwordConfirmation.failed');
    } catch (error: any) {
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      // Generic error
      throw new Error(ErrorTranslation.t('auth.errors.passwordConfirmation.failed'));
    }
  }

  /**
   * Initiate forgot password flow
   */
  static async forgotPassword(email: string): Promise<void> {
    try {
      await resetPassword({
        username: email,
      });
    } catch (error: any) {
      if (error.name === 'UserNotFoundException') {
        throw ErrorTranslation.createError('auth.errors.forgotPassword.userNotFound');
      }
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      // Generic error
      throw new Error(ErrorTranslation.t('auth.errors.forgotPassword.sendCodeFailed'));
    }
  }

  /**
   * Confirm forgot password with verification code and new password
   */
  static async confirmForgotPassword(email: string, confirmationCode: string, newPassword: string): Promise<void> {
    try {
      await confirmResetPassword({
        username: email,
        confirmationCode,
        newPassword,
      });
    } catch (error: any) {
      // Handle specific Cognito errors
      if (error.name === 'CodeMismatchException') {
        throw ErrorTranslation.createError('auth.errors.cognito.codeMismatch', { errorName: error.name }); // Need this error.name to control the UI flow
      }

      if (error.name === 'ExpiredCodeException') {
        throw ErrorTranslation.createError('auth.errors.cognito.expiredCode', { errorName: error.name });
      }

      if (error.name === 'InvalidParameterException') {
        throw ErrorTranslation.createError('auth.errors.cognito.invalidParameter');
      }

      if (error.name === 'LimitExceededException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }

      // Generic error handling
      throw new Error(ErrorTranslation.t('auth.errors.forgotPassword.resetFailed'));
    }
  }

  /**
   * Change password for authenticated user
   */
  static async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      await updatePassword({
        oldPassword: currentPassword,
        newPassword,
      });
    } catch (error: any) {
      if (error.name === 'NotAuthorizedException') {
        throw ErrorTranslation.createError('auth.errors.changePassword.incorrectPassword');
      }
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      // Generic error
      throw new Error(ErrorTranslation.t('auth.errors.changePassword.changeFailed'));
    }
  }

  /**
   * Sign out current user
   */
  static async logout(): Promise<void> {
    try {
      await signOut();
    } catch {
      // Generic error
      throw new Error(ErrorTranslation.t('auth.errors.auth.logoutFailed'));
    }
  }

  /**
   * Get current authenticated user with role and tenant information from JWT
   */
  static async getCurrentUser(): Promise<AuthUser> {
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();

      const userAttributes = user.signInDetails?.loginId
        ? {
            email: user.signInDetails.loginId,
          }
        : {};

      // Get the ID token to extract role and other claims
      const idToken = session.tokens?.idToken?.toString();
      let roleInfo: Partial<AuthUser> = {};

      if (idToken) {
        try {
          const decoded = jwtDecode(idToken) as any;
          roleInfo = {
            sub: decoded.sub,
            cognitoUsername: decoded['cognito:username'] || decoded.username,
            role: decoded['custom:role'],
            tenantId: decoded['custom:tenantId'],
            customerId: decoded['custom:customerId'],
          };
        } catch (decodeError) {
          console.warn('Failed to decode JWT token:', decodeError);
        }
      }

      // Get MFA status from Cognito
      let mfaEnabled = false;
      try {
        const mfaPreference = await fetchMFAPreference();
        mfaEnabled = mfaPreference.enabled?.includes('TOTP') || false;
      } catch (error) {
        console.warn('Failed to fetch MFA preference:', error);
      }

      return {
        id: user.userId,
        email: userAttributes.email || '',
        ...roleInfo,
        mfaEnabled,
      };
    } catch {
      throw ErrorTranslation.createError('auth.errors.auth.noUser');
    }
  }

  /**
   * Check if user is currently authenticated
   */
  static async isAuthenticated(): Promise<boolean> {
    try {
      await getCurrentUser();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get user session (access token, etc.)
   */
  static async getSession() {
    try {
      return await fetchAuthSession();
    } catch {
      throw ErrorTranslation.createError('auth.errors.auth.noSession');
    }
  }

  /**
   * Setup MFA for current user - returns secret and QR code URL
   */
  static async setupMFA(): Promise<MfaSetupData> {
    try {
      const user = await getCurrentUser();
      const email = user.signInDetails?.loginId || '';
      
      const totpSetup = await setUpTOTP();
      const secret = totpSetup.sharedSecret;
      
      // Generate QR code URL for authenticator apps
      // Format: otpauth://totp/Aware:{email}?secret={secret}&issuer=Aware
      const qrCodeUrl = `otpauth://totp/flashflood.info:${encodeURIComponent(email)}?secret=${secret}&issuer=Aware%20-%20awaremonitoringsystems.com`;
      
      return { secret, qrCodeUrl };
    } catch (error: any) {
      console.error('MFA setup error:', error);
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      throw ErrorTranslation.createError('auth.twoFactor.errors.setupFailed');
    }
  }

  /**
   * Verify MFA setup with TOTP code
   */
  static async verifyMFASetup(code: string): Promise<void> {
    try {
      await verifyTOTPSetup({ code });
    } catch (error: any) {
      console.error('MFA verification error:', error);
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      throw ErrorTranslation.createError('auth.twoFactor.errors.invalidCode');
    }
  }

  /**
   * Enable MFA for current user
   */
  static async enableMFA(): Promise<void> {
    try {
      await updateMFAPreference({ totp: 'PREFERRED' });
    } catch (error: any) {
      console.error('Enable MFA error:', error);
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      throw ErrorTranslation.createError('auth.twoFactor.errors.setupFailed');
    }
  }

  /**
   * Disable MFA for current user (requires password confirmation)
   */
  static async disableMFA(password: string): Promise<void> {
    try {
      // Verify password by attempting to change it to itself
      // This is a workaround since Amplify doesn't provide a direct password verification API
      const user = await getCurrentUser();
      const email = user.signInDetails?.loginId || '';
      
      if (!email) {
        throw new Error('No user email found');
      }
      
      // Try to update password with the same password to verify credentials
      // If password is wrong, this will throw NotAuthorizedException
      try {
        await updatePassword({
          oldPassword: password,
          newPassword: password,
        });
      } catch (verifyError: any) {
        if (verifyError.name === 'NotAuthorizedException') {
          throw ErrorTranslation.createError('auth.twoFactor.errors.incorrectPassword');
        }
        if (verifyError.name === 'LimitExceededException' || verifyError.name === 'TooManyRequestsException') {
          throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
        }
        throw verifyError;
      }
      
      // Disable MFA
      await updateMFAPreference({ totp: 'DISABLED' });
    } catch (error: any) {
      console.error('Disable MFA error:', error);
      // Re-throw already translated errors (from inner catch blocks)
      if (error.name === 'Error') {
        throw error;
      }
      if (error.name === 'NotAuthorizedException') {
        throw ErrorTranslation.createError('auth.twoFactor.errors.incorrectPassword');
      }
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      throw ErrorTranslation.createError('auth.twoFactor.errors.disableFailed');
    }
  }

  /**
   * Verify MFA code during login
   */
  static async verifyMFACode(code: string): Promise<AuthUser> {
    try {
      const result = await confirmSignIn({
        challengeResponse: code,
      });

      if (result.isSignedIn) {
        return await this.getCurrentUser();
      }

      throw ErrorTranslation.createError('auth.twoFactor.errors.verifyFailed');
    } catch (error: any) {
      console.error('MFA code verification error:', error);
      if (error.name === 'LimitExceededException' || error.name === 'TooManyRequestsException') {
        throw ErrorTranslation.createError('auth.errors.cognito.limitExceeded');
      }
      throw ErrorTranslation.createError('auth.twoFactor.errors.invalidCode');
    }
  }

  /**
   * Get MFA preference for current user
   */
  static async getMFAPreference(): Promise<{ enabled: boolean; preferred: string | undefined }> {
    try {
      const preference = await fetchMFAPreference();
      return {
        enabled: preference.enabled?.includes('TOTP') || false,
        preferred: preference.preferred,
      };
    } catch (error: any) {
      console.error('Get MFA preference error:', error);
      return { enabled: false, preferred: undefined };
    }
  }
}
