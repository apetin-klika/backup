import React, { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { LoginModal } from '../auth/LoginModal';
import { NewPasswordModal } from '../auth/NewPasswordModal';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import { TwoFactorVerifyModal } from './TwoFactorVerifyModal';

interface ProtectedRouteProps {
  children: ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, challengeName } = useAuth();

  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState(false);

  useEffect(() => {
    if (challengeName === 'RESET_PASSWORD') {
      setIsForgotPasswordModalOpen(true);
    }
  }, [challengeName]);

  // Handle MFA challenge
  if (challengeName === 'SOFTWARE_TOKEN_MFA') {
    return <TwoFactorVerifyModal open={true} />;
  }

  // Handle new password required challenge
  if (challengeName === 'NEW_PASSWORD_REQUIRED') {
    return <NewPasswordModal open={true} />;
  }

  if (challengeName === 'PASSWORD_RESET_REQUIRED') {
    // TODO: Implement password reset modal
    return <ForgotPasswordModal open={isForgotPasswordModalOpen} onClose={() => setIsForgotPasswordModalOpen(false)} />;
  }

  if (isForgotPasswordModalOpen) {
    return <ForgotPasswordModal open={isForgotPasswordModalOpen} onClose={() => setIsForgotPasswordModalOpen(false)} />;
  }

  // If not authenticated, show login modal
  if (!isAuthenticated) {
    console.log('User is not authenticated, showing login modal.');
    return (
      <>
        <LoginModal open={!isAuthenticated} onForgotPasswordClick={() => setIsForgotPasswordModalOpen(true)} />
      </>
    );
  }

  // If authenticated, render children
  return <>{children}</>;
};
