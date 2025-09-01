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
} from '@aws-amplify/auth';
import { jwtDecode } from 'jwt-decode';
import type { LoginCredentials, AuthUser } from '../types/auth';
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
    } catch {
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

      console.log('Current user attributes:', JSON.stringify(userAttributes, null, 2));
      console.log('Current user:', JSON.stringify(user, null, 2));
      console.log('Decoded role info:', JSON.stringify(roleInfo, null, 2));

      return {
        id: user.userId,
        email: userAttributes.email || '',
        ...roleInfo,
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
}
