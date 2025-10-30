import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Alert,
  CircularProgress,
  TextField,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';

interface TwoFactorVerifyModalProps {
  open: boolean;
}

export const TwoFactorVerifyModal: React.FC<TwoFactorVerifyModalProps> = ({ open }) => {
  const { t } = useTranslation();
  const { verifyMFACode, isLoading, error, clearError } = useAuth();

  const [code, setCode] = useState('');

  useEffect(() => {
    if (!open) {
      setCode('');
      clearError();
    }
  }, [open]);

  const handleVerify = async () => {
    if (code.length !== 6) {
      return;
    }

    try {
      await verifyMFACode(code);
    } catch (error) {
      console.error('Verify MFA code error:', error);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && code.length === 6) {
      handleVerify();
    }
  };

  return (
    <Dialog
      open={open}
      maxWidth="xs"
      fullWidth
      disableEscapeKeyDown
      PaperProps={{
        sx: {
          borderRadius: 2,
        },
      }}
    >
      <DialogTitle>
        <Typography variant="h6">{t('auth.twoFactor.verify.title')}</Typography>
      </DialogTitle>

      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {t('auth.twoFactor.verify.description')}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <TextField
          value={code}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, '').slice(0, 6);
            setCode(value);
          }}
          onKeyPress={handleKeyPress}
          placeholder={t('auth.twoFactor.verify.placeholder')}
          inputProps={{
            maxLength: 6,
            style: { textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' },
          }}
          fullWidth
          autoFocus
        />
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button variant="contained" onClick={handleVerify} disabled={isLoading || code.length !== 6} fullWidth>
          {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.twoFactor.verify.verifyButton')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
