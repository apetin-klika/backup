import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  Typography,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  LinearProgress,
} from '@mui/material';
import {
  Close as CloseIcon,
  Email as EmailIcon,
  Lock as LockIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import OtpInput from './OtpInput';
import { useToast } from '../../hooks/useToast';

interface ForgotPasswordModalProps {
  open: boolean;
  onClose: () => void;
}

interface PasswordValidation {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const {
    forgotPassword,
    confirmForgotPassword,
    isLoading,
    error,
    clearError,
    // forgotPasswordStep,
    // setForgotPasswordStep,
    // setForgotPasswordEmail,
    // forgotPasswordEmail,
  } = useAuth();
  const [confirmationCode, setConfirmationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [forgotPasswordStep, setForgotPasswordStep] = useState(0);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToast();

  const steps = [
    t('auth.forgotPassword.steps.enterEmail'),
    t('auth.forgotPassword.steps.verifyCode'),
    t('auth.forgotPassword.steps.newPassword'),
  ];

  // Password validation rules
  const validatePassword = (password: string): PasswordValidation => {
    return {
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    };
  };

  const validation = validatePassword(newPassword);
  const isPasswordValid = Object.values(validation).every(Boolean);
  const passwordsMatch = newPassword === confirmPassword;

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForgotPasswordEmail(event.target.value);
    clearError();
    setValidationErrors([]);
  };

  const handleCodeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.replace(/\D/g, ''); // Only allow digits
    setConfirmationCode(value);
    clearError();
    setValidationErrors([]); // Clear validation errors while typing
  };

  const handleKeyPress = (event: React.KeyboardEvent, action: () => void) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      action();
    }
  };

  const handleResendCode = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!forgotPasswordEmail) return;

    try {
      await forgotPassword(forgotPasswordEmail);
      // Clear any existing code when resending
      setConfirmationCode('');
      if (codeRef.current) {
        codeRef.current.value = '';
      }
    } catch (error) {
      console.error('Resend code error:', error);
    }
  };

  const handleNewPasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setNewPassword(event.target.value);
    clearError();
    setValidationErrors([]);
  };

  const handleConfirmPasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setConfirmPassword(event.target.value);
    clearError();
    setValidationErrors([]);
  };

  const validateEmailStep = (): boolean => {
    const errors: string[] = [];

    if (!forgotPasswordEmail) {
      errors.push(t('auth.forgotPassword.validation.emailRequired'));
    } else if (!/\S+@\S+\.\S+/.test(forgotPasswordEmail)) {
      errors.push(t('auth.forgotPassword.validation.validEmail'));
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const validateCodeStep = (): boolean => {
    const errors: string[] = [];

    if (!confirmationCode) {
      errors.push(t('auth.forgotPassword.validation.codeRequired'));
    } else if (confirmationCode.length !== 6) {
      errors.push(t('auth.forgotPassword.validation.codeLength'));
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const validatePasswordStep = (): boolean => {
    const errors: string[] = [];

    if (!newPassword) {
      errors.push(t('auth.forgotPassword.validation.passwordRequired'));
    } else if (!isPasswordValid) {
      errors.push(t('auth.forgotPassword.validation.passwordRequirements'));
    }

    if (!confirmPassword) {
      errors.push(t('auth.forgotPassword.validation.confirmPasswordRequired'));
    } else if (!passwordsMatch) {
      errors.push(t('auth.forgotPassword.validation.passwordMismatch'));
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSendCode = async () => {
    if (!validateEmailStep()) {
      return;
    }

    try {
      await forgotPassword(forgotPasswordEmail);
      setForgotPasswordStep(1);
      // Focus the code input after a short delay to ensure it's rendered
      setTimeout(() => {
        if (codeRef.current) {
          codeRef.current.focus();
        }
      }, 100);
    } catch (error) {
      console.error('Send code error:', error);
    }
  };

  const handleVerifyCode = () => {
    if (!validateCodeStep()) {
      return;
    }
    setForgotPasswordStep(2);
  };

  const handleResetPassword = async () => {
    if (!validatePasswordStep()) {
      return;
    }

    try {
      await confirmForgotPassword(forgotPasswordEmail, confirmationCode, newPassword);

      // Show success and close modal
      handleClose();

      addToast(t('auth.forgotPassword.success'), 'success');
    } catch (error) {
      if (error && typeof error === 'object' && 'name' in error) {
        const errorName = (error as Error).name;
        if (errorName === 'CodeMismatchException' || errorName === 'ExpiredCodeException') {
          // Go back to verification step if code is invalid
          setForgotPasswordStep(1);
          setConfirmationCode('');
          if (codeRef.current) {
            codeRef.current.value = '';
          }
        }
      }
      console.error('Reset password error:', error);
    }
  };

  const resetForm = () => {
    setForgotPasswordStep(0);
    setForgotPasswordEmail('');
    setConfirmationCode('');
    setNewPassword('');
    setConfirmPassword('');
    setValidationErrors([]);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    clearError();
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const getPasswordStrength = (): number => {
    const validCount = Object.values(validation).filter(Boolean).length;
    return (validCount / 5) * 100;
  };

  const getPasswordStrengthColor = (): string => {
    const strength = getPasswordStrength();
    if (strength < 40) return 'error';
    if (strength < 80) return 'warning';
    return 'success';
  };

  const ValidationItem: React.FC<{ isValid: boolean; text: string }> = ({ isValid, text }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
      {isValid ? (
        <CheckCircleIcon sx={{ fontSize: 16, color: 'success.main' }} />
      ) : (
        <CancelIcon sx={{ fontSize: 16, color: 'error.main' }} />
      )}
      <Typography
        variant="body2"
        sx={{
          color: isValid ? 'success.main' : 'error.main',
          fontSize: '0.875rem',
        }}
      >
        {text}
      </Typography>
    </Box>
  );

  const renderStepContent = () => {
    switch (forgotPasswordStep) {
      case 0:
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <EmailIcon sx={{ color: 'primary.main' }} />
              <Typography variant="h6">{t('auth.forgotPassword.step1.title')}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('auth.forgotPassword.step1.description')}
            </Typography>
            <TextField
              label={t('auth.forgotPassword.step1.emailLabel')}
              type="email"
              value={forgotPasswordEmail}
              onChange={handleEmailChange}
              onKeyPress={(e) => handleKeyPress(e, handleSendCode)}
              fullWidth
              required
              autoComplete="email"
              autoFocus
            />
          </Box>
        );

      case 1:
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <EmailIcon sx={{ color: 'primary.main' }} />
              <Typography variant="h6">{t('auth.forgotPassword.step2.title')}</Typography>
            </Box>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 3 }}
              dangerouslySetInnerHTML={{
                __html: t('auth.forgotPassword.step2.description', { email: forgotPasswordEmail }),
              }}
            />

            <OtpInput
              label={t('auth.forgotPassword.step2.codeLabel')}
              value={confirmationCode}
              onChange={handleCodeChange}
              onKeyPress={(e) => handleKeyPress(e, handleVerifyCode)}
              onResendCode={handleResendCode}
              innerRef={codeRef}
              placeholder="000000"
              resendCooldownTimeout={60000} // 60 seconds cooldown
              id="verification-code"
              autoFocus
              disabled={isLoading}
              error={validationErrors.some((error) => error.includes('code'))}
              helperText={validationErrors.find((error) => error.includes('code'))}
            />
          </Box>
        );

      case 2:
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <LockIcon sx={{ color: 'primary.main' }} />
              <Typography variant="h6">{t('auth.forgotPassword.step3.title')}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('auth.forgotPassword.step3.description')}
            </Typography>

            <TextField
              label={t('auth.forgotPassword.step3.passwordLabel')}
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={handleNewPasswordChange}
              onKeyPress={(e) =>
                handleKeyPress(e, () => {
                  const confirmPasswordField = document.getElementById('confirm-password') as HTMLInputElement;
                  if (confirmPasswordField) {
                    confirmPasswordField.focus();
                  }
                })
              }
              fullWidth
              required
              margin="normal"
              autoComplete="new-password"
              InputProps={{
                endAdornment: (
                  <IconButton onClick={() => setShowNewPassword(!showNewPassword)} edge="end" size="small">
                    {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                ),
              }}
            />

            {newPassword && (
              <Box sx={{ mt: 2, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    {t('auth.forgotPassword.passwordStrength.label')}
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={getPasswordStrength()}
                    color={getPasswordStrengthColor() as 'error' | 'warning' | 'success'}
                    sx={{ flexGrow: 1, height: 6, borderRadius: 3 }}
                  />
                </Box>

                <Box sx={{ pl: 2 }}>
                  <ValidationItem
                    isValid={validation.minLength}
                    text={t('auth.forgotPassword.passwordRequirements.minLength')}
                  />
                  <ValidationItem
                    isValid={validation.hasUppercase}
                    text={t('auth.forgotPassword.passwordRequirements.uppercase')}
                  />
                  <ValidationItem
                    isValid={validation.hasLowercase}
                    text={t('auth.forgotPassword.passwordRequirements.lowercase')}
                  />
                  <ValidationItem
                    isValid={validation.hasNumber}
                    text={t('auth.forgotPassword.passwordRequirements.number')}
                  />
                  <ValidationItem
                    isValid={validation.hasSpecialChar}
                    text={t('auth.forgotPassword.passwordRequirements.specialChar')}
                  />
                </Box>
              </Box>
            )}

            <TextField
              id="confirm-password"
              label={t('auth.forgotPassword.step3.confirmPasswordLabel')}
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={handleConfirmPasswordChange}
              onKeyPress={(e) => handleKeyPress(e, handleResetPassword)}
              fullWidth
              required
              margin="normal"
              autoComplete="new-password"
              error={confirmPassword.length > 0 && !passwordsMatch}
              helperText={
                confirmPassword.length > 0 && !passwordsMatch
                  ? t('auth.forgotPassword.validation.passwordMismatch')
                  : ''
              }
              InputProps={{
                endAdornment: (
                  <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end" size="small">
                    {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                ),
              }}
            />
          </Box>
        );

      default:
        return null;
    }
  };

  const getActionButton = () => {
    switch (forgotPasswordStep) {
      case 0:
        return (
          <Button
            onClick={handleSendCode}
            variant="contained"
            disabled={isLoading || !forgotPasswordEmail}
            sx={{ textTransform: 'none', minWidth: 120 }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.forgotPassword.buttons.sendCode')}
          </Button>
        );

      case 1:
        return (
          <Button
            onClick={handleVerifyCode}
            variant="contained"
            disabled={!confirmationCode || confirmationCode.length !== 6}
            sx={{ textTransform: 'none', minWidth: 120 }}
          >
            {t('auth.forgotPassword.buttons.verifyCode')}
          </Button>
        );

      case 2:
        return (
          <Button
            onClick={handleResetPassword}
            variant="contained"
            disabled={isLoading || !newPassword || !confirmPassword || !isPasswordValid || !passwordsMatch}
            sx={{ textTransform: 'none', minWidth: 120 }}
          >
            {isLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              t('auth.forgotPassword.buttons.resetPassword')
            )}
          </Button>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => {
        if (reason === 'backdropClick') {
          return; // Prevent closing on backdrop click
        }
        handleClose();
      }}
      maxWidth="sm"
      fullWidth
      disableRestoreFocus
      // Keep mounted to preserve entered values when toggling visibility from parent
      keepMounted
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxWidth: 500,
        },
      }}
    >
      <DialogTitle
        // onClick={() => {
        //   // TODO: Remove in prod - shortcut for DEBUG, BUT DO NOT TOUCH YET!
        //   setForgotPasswordStep(1);
        // }}
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
        }}
      >
        <Typography
          component="span"
          variant="h6"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {t('auth.forgotPassword.title')}
        </Typography>

        <IconButton
          onClick={handleClose}
          sx={{
            color: 'grey.500',
            '&:hover': {
              backgroundColor: 'grey.100',
            },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        <Stepper activeStep={forgotPasswordStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {validationErrors.length > 0 && (
          <Alert severity="error" sx={{ mb: 3 }}>
            <ul style={{ margin: 0, paddingLeft: 0, listStyleType: 'none' }}>
              {validationErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </Alert>
        )}

        {renderStepContent()}
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        {/* <Button
          variant="text"
          onClick={() => handleSendCode()}
          disabled={isLoading}
          sx={{ textTransform: 'none' }}
        >
          Resend code
        </Button> */}

        <Button onClick={handleClose} variant="outlined" sx={{ textTransform: 'none' }} disabled={isLoading}>
          {t('auth.forgotPassword.buttons.cancel')}
        </Button>
        {getActionButton()}
      </DialogActions>
    </Dialog>
  );
};
