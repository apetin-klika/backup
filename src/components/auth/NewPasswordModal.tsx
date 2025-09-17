import React, { useState } from 'react';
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
  LinearProgress,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';

interface NewPasswordModalProps {
  open: boolean;
}

interface PasswordValidation {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export const NewPasswordModal: React.FC<NewPasswordModalProps> = ({ open }) => {
  const { t } = useTranslation();
  const { confirmNewPassword, isLoading, error, clearError } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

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

  const handleNewPasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setNewPassword(value);
    clearError();
    setValidationErrors([]);
  };

  const handleConfirmPasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setConfirmPassword(event.target.value);
    clearError();
    setValidationErrors([]);
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (!newPassword) {
      errors.push(t('auth.newPasswordModal.validation.passwordRequired'));
    } else if (!isPasswordValid) {
      errors.push(t('auth.newPasswordModal.validation.passwordRequirements'));
    }

    if (!confirmPassword) {
      errors.push(t('auth.newPasswordModal.validation.confirmPasswordRequired'));
    } else if (!passwordsMatch) {
      errors.push(t('auth.newPasswordModal.validation.passwordMismatch'));
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await confirmNewPassword(newPassword);
      // Reset form on success
      setNewPassword('');
      setConfirmPassword('');
      setValidationErrors([]);
    } catch (error) {
      // Error is handled by AuthContext
      console.error('Password confirmation error:', error);
    }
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

  return (
    <Dialog
      open={open}
      onClose={() => {}} // Cannot close this modal - user must set new password
      maxWidth="sm"
      fullWidth
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxWidth: 500,
        },
      }}
    >
      <DialogTitle
        sx={{
          fontSize: '1.5rem',
          fontWeight: 500,
          pb: 1,
        }}
      >
        {t('auth.newPasswordModal.title')}
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('auth.newPasswordModal.description')}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {validationErrors.length > 0 && (
            <Alert severity="error" sx={{ mb: 3 }}>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {validationErrors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </Alert>
          )}

          <TextField
            label={t('auth.newPasswordModal.newPassword')}
            type={showNewPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={handleNewPasswordChange}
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
                  {t('auth.newPasswordModal.passwordStrength.label')}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={getPasswordStrength()}
                  color={getPasswordStrengthColor() as 'error' | 'warning' | 'success'}
                  sx={{ flexGrow: 1, height: 6, borderRadius: 3 }}
                />
              </Box>

              <Box sx={{ pl: 2 }}>
                <ValidationItem isValid={validation.minLength} text={t('auth.newPasswordModal.passwordRequirements.minLength')} />
                <ValidationItem isValid={validation.hasUppercase} text={t('auth.newPasswordModal.passwordRequirements.uppercase')} />
                <ValidationItem isValid={validation.hasLowercase} text={t('auth.newPasswordModal.passwordRequirements.lowercase')} />
                <ValidationItem isValid={validation.hasNumber} text={t('auth.newPasswordModal.passwordRequirements.number')} />
                <ValidationItem isValid={validation.hasSpecialChar} text={t('auth.newPasswordModal.passwordRequirements.specialChar')} />
              </Box>
            </Box>
          )}

          <TextField
            label={t('auth.newPasswordModal.confirmPassword')}
            type={showConfirmPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={handleConfirmPasswordChange}
            fullWidth
            required
            margin="normal"
            autoComplete="new-password"
            error={confirmPassword.length > 0 && !passwordsMatch}
            helperText={confirmPassword.length > 0 && !passwordsMatch ? t('auth.newPasswordModal.validation.passwordMismatch') : ''}
            InputProps={{
              endAdornment: (
                <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end" size="small">
                  {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              ),
            }}
          />
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            type="submit"
            variant="contained"
            disabled={isLoading || !newPassword || !confirmPassword || !isPasswordValid || !passwordsMatch}
            sx={{
              textTransform: 'none',
              minWidth: 140,
            }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.newPasswordModal.setPassword')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
