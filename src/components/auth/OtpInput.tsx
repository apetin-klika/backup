import React, { useState, useEffect } from 'react';
import { Button, TextField, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';

export type OtpInputType = {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyPress?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  resendCooldownTimeout?: number;
  onResendCode: (event: React.MouseEvent<HTMLButtonElement>) => void;
  id?: string;
  innerRef?: React.RefObject<HTMLInputElement | null>;
  placeholder?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
};

const OtpInput = ({
  label,
  value,
  onChange,
  onKeyPress,
  onResendCode,
  resendCooldownTimeout = 30000, // 30 seconds default
  id = 'otp-input',
  innerRef,
  placeholder = '000000',
  autoFocus = false,
  disabled = false,
  error = false,
  helperText,
}: OtpInputType) => {
  const { t } = useTranslation();
  const resendButtonActiveLabel = t('auth.otpInput.resendCode');
  const resendButtonInactiveLabel = t('auth.otpInput.codeSent');

  const [buttonDisabled, setButtonDisabled] = useState(false);
  const [buttonLabel, setButtonLabel] = useState(resendButtonActiveLabel);
  const [countdown, setCountdown] = useState(0);
  const [timerId, setTimerId] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [intervalId, setIntervalId] = useState<ReturnType<typeof setInterval> | null>(null);

  const disableButton = () => {
    setButtonDisabled(true);
    setCountdown(Math.ceil(resendCooldownTimeout / 1000));
  };

  const enableButton = () => {
    setButtonDisabled(false);
    setButtonLabel(resendButtonActiveLabel);
    setCountdown(0);
  };

  const handleResendCode = (event: React.MouseEvent<HTMLButtonElement>) => {
    disableButton();
    onResendCode(event);

    // Start countdown
    const newIntervalId = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          enableButton();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setIntervalId(newIntervalId);

    const newTimerId = setTimeout(() => {
      enableButton();
      if (newIntervalId) {
        clearInterval(newIntervalId);
      }
    }, resendCooldownTimeout);
    setTimerId(newTimerId);
  };

  useEffect(() => {
    if (countdown > 0) {
      setButtonLabel(`${resendButtonInactiveLabel} (${countdown}s)`);
    } else {
      setButtonLabel(resendButtonActiveLabel);
    }
  }, [countdown]);

  useEffect(() => {
    return () => {
      if (timerId) {
        clearTimeout(timerId);
      }
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [timerId, intervalId]);

  return (
    <Box>
      <TextField
        id={id}
        label={label}
        value={value}
        onChange={onChange}
        onKeyPress={onKeyPress}
        inputRef={innerRef}
        fullWidth
        required
        type="text"
        inputProps={{ 
          maxLength: 6,
          autoComplete: 'one-time-code',
          pattern: '[0-9]*',
          inputMode: 'numeric',
        }}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        error={error}
        helperText={helperText}
        sx={{
          '& input': {
            textAlign: 'center',
            fontSize: '1.2rem',
            letterSpacing: '0.3em',
            fontFamily: 'monospace',
          },
        }}
      />
      
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
        {/* <Typography variant="body2" color="text.secondary">
          Didn't receive the code?
        </Typography> */}
        <Button
          type="button"
          variant="text"
          onClick={handleResendCode}
          disabled={buttonDisabled || disabled}
          sx={{ 
            textTransform: 'none',
            minWidth: 'auto',
            fontWeight: 500,
          }}
        >
          {buttonLabel}
        </Button>
      </Box>
    </Box>
  );
};

OtpInput.displayName = 'OtpInput';
export default OtpInput;
