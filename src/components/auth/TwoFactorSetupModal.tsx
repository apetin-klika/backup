import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Alert,
  CircularProgress,
  TextField,
  IconButton,
} from '@mui/material';
import { ContentCopy as ContentCopyIcon } from '@mui/icons-material';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useSafeTimeout } from '../../hooks/useSafeTimeout';

interface TwoFactorSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export const TwoFactorSetupModal: React.FC<TwoFactorSetupModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const { setupMFA, verifyMFASetup, enableMFA, isLoading, error, clearError, mfaSetupData } = useAuth();
  const { setSafeTimeout, clearSafeTimeout } = useSafeTimeout();

  const [activeStep, setActiveStep] = useState(0);
  const [verificationCode, setVerificationCode] = useState('');
  const [copied, setCopied] = useState(false);

  const steps = [t('auth.twoFactor.setup.step1'), t('auth.twoFactor.setup.step2')];

  useEffect(() => {
    if (open && !mfaSetupData) {
      handleSetupMFA();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      // Reset state when modal closes
      setActiveStep(0);
      setVerificationCode('');
      setCopied(false);
      clearError();
      clearSafeTimeout();
    }
  }, [open, clearError, clearSafeTimeout]);

  const handleSetupMFA = async () => {
    try {
      await setupMFA();
    } catch (error) {
      console.error('Setup MFA error:', error);
    }
  };

  const handleCopySecret = () => {
    if (mfaSetupData?.secret) {
      // Try modern Clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(mfaSetupData.secret)
          .then(() => {
            setCopied(true);
            setSafeTimeout(() => setCopied(false), 2000);
          })
          .catch(() => {
            // Fallback to textarea method
            copyToClipboardFallback(mfaSetupData.secret);
          });
      } else {
        // Fallback for browsers without Clipboard API
        copyToClipboardFallback(mfaSetupData.secret);
      }
    }
  };

  const copyToClipboardFallback = (text: string) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);

    try {
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      // @ts-ignore - execCommand is deprecated but needed as fallback for older browsers
      const successful = document.execCommand('copy');
      if (successful) {
        setCopied(true);
        setSafeTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error('Failed to copy text:', err);
    } finally {
      document.body.removeChild(textarea);
    }
  };

  const handleNext = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
    clearError();
  };

  const handleVerifyAndEnable = async () => {
    if (verificationCode.length !== 6) {
      return;
    }

    try {
      await verifyMFASetup(verificationCode);
      await enableMFA();
      onClose();
    } catch (error) {
      console.error('Verify and enable MFA error:', error);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
        },
      }}
    >
      <DialogTitle>
        <Typography variant="h6">{t('auth.twoFactor.setup.title')}</Typography>
      </DialogTitle>

      <DialogContent>
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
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

        {activeStep === 0 && (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('auth.twoFactor.setup.instructions')}
            </Typography>

            {isLoading && !mfaSetupData ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : (
              mfaSetupData && (
                <>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      mb: 3,
                      p: 2,
                      bgcolor: 'background.paper',
                    }}
                  >
                    <QRCodeSVG value={mfaSetupData.qrCodeUrl} size={200} level="M" />
                  </Box>

                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {t('auth.twoFactor.setup.manualEntry')}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TextField
                        value={mfaSetupData.secret}
                        fullWidth
                        InputProps={{
                          readOnly: true,
                          sx: { fontFamily: 'monospace', fontSize: '0.875rem' },
                        }}
                        size="small"
                      />
                      <IconButton onClick={handleCopySecret} size="small" color={copied ? 'success' : 'default'}>
                        <ContentCopyIcon />
                      </IconButton>
                    </Box>
                  </Box>

                  <Typography variant="caption" color="text.secondary">
                    {t('auth.twoFactor.setup.appRecommendations')}
                  </Typography>
                </>
              )
            )}
          </Box>
        )}

        {activeStep === 1 && (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('auth.twoFactor.setup.enterCode')}
            </Typography>

            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
              <TextField
                value={verificationCode}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setVerificationCode(value);
                }}
                placeholder={t('auth.twoFactor.verify.placeholder')}
                inputProps={{
                  maxLength: 6,
                  style: { textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' },
                }}
                fullWidth
                autoFocus
              />
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} disabled={isLoading}>
          {t('common.cancel')}
        </Button>
        {activeStep > 0 && (
          <Button onClick={handleBack} disabled={isLoading}>
            {t('common.back')}
          </Button>
        )}
        {activeStep === 0 ? (
          <Button variant="contained" onClick={handleNext} disabled={isLoading || !mfaSetupData}>
            {t('common.next')}
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={handleVerifyAndEnable}
            disabled={isLoading || verificationCode.length !== 6}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t('auth.twoFactor.setup.verifyButton')}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
