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
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface PasswordValidation {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const { changePassword, isLoading, error, clearError } = useAuth();
  const [formData, setFormData] = useState<ChangePasswordData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState('');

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

  const validation = validatePassword(formData.newPassword);
  const isPasswordValid = Object.values(validation).every(Boolean);
  const passwordsMatch = formData.newPassword === formData.confirmPassword;

  const handleChange = (field: keyof ChangePasswordData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [field]: event.target.value,
    }));

    // Clear validation errors and success message when user starts typing
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
    if (successMessage) {
      setSuccessMessage('');
    }
    clearError();
  };

  const resetForm = () => {
    setFormData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setValidationErrors([]);
    setSuccessMessage('');
    clearError();
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (!formData.currentPassword) {
      errors.push(t('auth.changePassword.currentPasswordRequired'));
    }

    if (!formData.newPassword) {
      errors.push(t('auth.changePassword.newPasswordRequired'));
    } else if (!isPasswordValid) {
      errors.push(t('auth.changePassword.minLength'));
    }

    if (!formData.confirmPassword) {
      errors.push(t('auth.changePassword.confirmPasswordRequired'));
    } else if (!passwordsMatch) {
      errors.push(t('auth.changePassword.passwordMismatch'));
    }

    if (formData.currentPassword && formData.newPassword && formData.currentPassword === formData.newPassword) {
      errors.push(t('auth.changePassword.passwordMustBeDifferent'));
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
      await changePassword(formData.currentPassword, formData.newPassword);
      setSuccessMessage(t('auth.changePassword.success'));
      // addToast('Password changed successfully!', 'success');
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch {
      // addToast(error || 'Failed to change password.', 'error');
    }
  };

  const getPasswordStrength = (): number => {
    const validCount = Object.values(validation).filter(Boolean).length;
    return (validCount / 5) * 100;
  };

  const getPasswordStrengthText = (): string => {
    const strength = getPasswordStrength();
    if (strength < 40) return t('auth.changePassword.passwordStrength.weak');
    if (strength < 80) return t('auth.changePassword.passwordStrength.medium');
    return t('auth.changePassword.passwordStrength.strong');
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
      onClose={handleClose}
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
          {t('auth.changePassword.title')}
        </Typography>

        <IconButton
          aria-label="close"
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

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('auth.changePassword.description')}
          </Typography>

          {successMessage && (
            <Alert severity="success" sx={{ mb: 3 }}>
              {successMessage}
            </Alert>
          )}

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {validationErrors.length > 0 && (
            <Alert severity="error" sx={{ mb: 3 }}>
              <Box>
                {validationErrors.map((error, index) => (
                  <Typography key={index} variant="body2">
                    {error}
                  </Typography>
                ))}
              </Box>
            </Alert>
          )}

          <TextField
            label={t('auth.changePassword.currentPassword')}
            type={showCurrentPassword ? 'text' : 'password'}
            value={formData.currentPassword}
            onChange={handleChange('currentPassword')}
            fullWidth
            required
            margin="normal"
            autoComplete="current-password"
            InputProps={{
              endAdornment: (
                <IconButton
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  edge="end"
                  size="small"
                  sx={{ mr: 1 }}
                >
                  {showCurrentPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              ),
            }}
          />

          <TextField
            label={t('auth.changePassword.newPassword')}
            type={showNewPassword ? 'text' : 'password'}
            value={formData.newPassword}
            onChange={handleChange('newPassword')}
            fullWidth
            required
            margin="normal"
            autoComplete="new-password"
            InputProps={{
              endAdornment: (
                <IconButton onClick={() => setShowNewPassword(!showNewPassword)} edge="end" size="small" sx={{ mr: 1 }}>
                  {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              ),
            }}
          />

          {formData.newPassword && (
            <Box sx={{ mt: 2, mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {t('auth.changePassword.passwordStrength.label')}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: `${getPasswordStrengthColor()}.main`,
                    fontWeight: 500,
                  }}
                >
                  {getPasswordStrengthText()}
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={getPasswordStrength()}
                color={getPasswordStrengthColor() as 'error' | 'warning' | 'success'}
                sx={{ mb: 2, height: 6, borderRadius: 3 }}
              />

              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {t('auth.changePassword.passwordRequirements.title')}
              </Typography>
              <ValidationItem
                isValid={validation.minLength}
                text={t('auth.changePassword.passwordRequirements.minLength')}
              />
              <ValidationItem
                isValid={validation.hasUppercase}
                text={t('auth.changePassword.passwordRequirements.uppercase')}
              />
              <ValidationItem
                isValid={validation.hasLowercase}
                text={t('auth.changePassword.passwordRequirements.lowercase')}
              />
              <ValidationItem
                isValid={validation.hasNumber}
                text={t('auth.changePassword.passwordRequirements.number')}
              />
              <ValidationItem
                isValid={validation.hasSpecialChar}
                text={t('auth.changePassword.passwordRequirements.specialChar')}
              />
            </Box>
          )}

          <TextField
            label={t('auth.changePassword.confirmPassword')}
            type={showConfirmPassword ? 'text' : 'password'}
            value={formData.confirmPassword}
            onChange={handleChange('confirmPassword')}
            fullWidth
            required
            margin="normal"
            autoComplete="new-password"
            error={formData.confirmPassword.length > 0 && !passwordsMatch}
            helperText={
              formData.confirmPassword.length > 0 && !passwordsMatch ? t('auth.changePassword.passwordMismatch') : ''
            }
            InputProps={{
              endAdornment: (
                <IconButton
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  edge="end"
                  size="small"
                  sx={{ mr: 1 }}
                >
                  {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              ),
            }}
          />
        </DialogContent>

        <DialogActions 
          sx={{ 
            p: 3, 
            pt: 2,
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 2, sm: 2 },
            alignItems: 'stretch'
          }}
        >
          <Button 
            onClick={handleClose} 
            variant="outlined"
            sx={{
              '&&': { ml: 0 },
              order: { xs: 2, sm: 1 }
            }}
          >
            {t('auth.changePassword.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={
              isLoading ||
              !formData.currentPassword ||
              !formData.newPassword ||
              !formData.confirmPassword ||
              !isPasswordValid ||
              !passwordsMatch
            }
            sx={{
              '&&': { ml: 0 },
              textTransform: 'none',
              minWidth: { xs: 'auto', sm: 120, md: 180 },
              fontSize: { xs: '0.875rem', sm: '0.875rem', md: '0.9375rem' },
              px: { xs: 2, sm: 2, md: 3 },
              py: { xs: 1, sm: 1 },
              order: { xs: 1, sm: 2 },
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.changePassword.change')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
