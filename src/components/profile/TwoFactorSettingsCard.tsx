import React, { useState } from 'react';
import {
  Typography,
  Box,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Security as SecurityIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { TwoFactorSetupModal } from '../auth/TwoFactorSetupModal';

export const TwoFactorSettingsCard: React.FC = () => {
  const { t } = useTranslation();
  const { user, disableMFA, isLoading, error, clearError } = useAuth();

  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [disableModalOpen, setDisableModalOpen] = useState(false);
  const [password, setPassword] = useState('');

  const isMfaEnabled = user?.mfaEnabled || false;

  const handleOpenSetupModal = () => {
    setSetupModalOpen(true);
  };

  const handleCloseSetupModal = () => {
    setSetupModalOpen(false);
    clearError();
  };

  const handleOpenDisableModal = () => {
    setDisableModalOpen(true);
    setPassword('');
  };

  const handleCloseDisableModal = () => {
    setDisableModalOpen(false);
    setPassword('');
    clearError();
  };

  const handleDisableMFA = async () => {
    if (!password) {
      return;
    }

    try {
      await disableMFA(password);
      handleCloseDisableModal();
    } catch (error) {
      console.error('Disable MFA error:', error);
    }
  };

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <SecurityIcon sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6">{t('auth.twoFactor.title')}</Typography>
      </Box>

      <Typography variant="body2" color="text.secondary" gutterBottom>
        {t('auth.twoFactor.subtitle')}
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', mt: 3 }}>
        <Box>
          <Typography variant="body2" fontWeight="medium">
            {t('auth.twoFactor.status')}:
          </Typography>
          <Chip
            label={isMfaEnabled ? t('auth.twoFactor.enabled') : t('auth.twoFactor.disabled')}
            color={isMfaEnabled ? 'success' : 'default'}
            size="small"
            sx={{ mt: 1 }}
          />
        </Box>

        {isMfaEnabled ? (
          <Button variant="outlined" color="error" onClick={handleOpenDisableModal} disabled={isLoading}>
            {t('auth.twoFactor.disableButton')}
          </Button>
        ) : (
          <Button variant="contained" onClick={handleOpenSetupModal} disabled={isLoading}>
            {t('auth.twoFactor.enable')}
          </Button>
        )}
      </Box>

      {/* Setup Modal */}
      <TwoFactorSetupModal open={setupModalOpen} onClose={handleCloseSetupModal} />

      {/* Disable Modal */}
      <Dialog open={disableModalOpen} onClose={handleCloseDisableModal} maxWidth="xs" fullWidth>
        <DialogTitle>{t('auth.twoFactor.disable.title')}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('auth.twoFactor.disable.description')}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TextField
            type="password"
            label={t('auth.twoFactor.disable.confirmPassword')}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) {
                clearError();
              }
            }}
            fullWidth
            autoFocus
            helperText={t('auth.twoFactor.disable.passwordRequired')}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={handleCloseDisableModal} disabled={isLoading}>
            {t('common.cancel')}
          </Button>
          <Button variant="contained" color="error" onClick={handleDisableMFA} disabled={isLoading || !password}>
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.twoFactor.disable.confirmButton')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
