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
  Link,
} from '@mui/material';
import {
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import type { LoginCredentials } from '../../types/auth';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onForgotPasswordClick: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ open, onClose, onForgotPasswordClick }) => {
  const { t } = useTranslation();
  const {
    login,
    isLoading,
    error,
    clearError,
  } = useAuth();

  const [credentials, setCredentials] = useState<LoginCredentials>({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Partial<LoginCredentials>>({});

  // Avoid excessive logging during renders

  const handleChange = (field: keyof LoginCredentials) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setCredentials((prev) => ({
      ...prev,
      [field]: event.target.value,
    }));

    // Clear validation error when user starts typing
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<LoginCredentials> = {};

    if (!credentials.email) {
      errors.email = t('auth.emailRequired');
    } else if (!/\S+@\S+\.\S+/.test(credentials.email)) {
      errors.email = t('auth.validEmailRequired');
    }

    if (!credentials.password) {
      errors.password = t('auth.passwordRequired');
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await login(credentials);
      // Reset form and close modal on successful login
      setCredentials({ email: '', password: '' });
      setValidationErrors({});
      onClose();
    } catch (error) {
      // Error is handled by AuthContext, just log for debugging
      console.error('Login error:', error);
    }
  };

  const handleClose = () => {
    setCredentials({ email: '', password: '' });
    setValidationErrors({});
    clearError();
    onClose();
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleForgotPassword = () => {
    // Clear any auth errors when opening forgot password
    clearError();
    onForgotPasswordClick();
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
      // Keep mounted to preserve inputs across internal modal flow changes
      keepMounted
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxWidth: 400,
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
          {t('auth.signIn')}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <LanguageSwitcher />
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
        </Box>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('auth.signInMessage')}
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <TextField
              label={t('auth.emailAddress')}
              type="email"
              value={credentials.email}
              onChange={handleChange('email')}
              fullWidth
              required
              error={!!validationErrors.email}
              helperText={validationErrors.email}
              margin="normal"
              autoComplete="email"
            />

            <TextField
              label={t('auth.password')}
              type={showPassword ? 'text' : 'password'}
              value={credentials.password}
              onChange={handleChange('password')}
              fullWidth
              required
              error={!!validationErrors.password}
              helperText={validationErrors.password}
              margin="normal"
              autoComplete="current-password"
              InputProps={{
                endAdornment: (
                  <IconButton onClick={togglePasswordVisibility} edge="end" size="small" sx={{ mr: 1 }}>
                    {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                ),
              }}
            />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={handleForgotPassword}
                sx={{
                  textDecoration: 'none',
                  color: 'primary.main',
                  cursor: 'pointer',
                  '&:hover': {
                    textDecoration: 'underline',
                  },
                }}
              >
                {t('auth.forgotPasswordLink')}
              </Link>
            </Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleClose} variant="outlined" sx={{ textTransform: 'none' }} disabled={isLoading}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isLoading || !credentials.email || !credentials.password}
            sx={{
              textTransform: 'none',
              ml: 2,
              minWidth: 100,
            }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.signIn')}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
