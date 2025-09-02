import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Button,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

interface BaseModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  disableBackdropClick?: boolean;
  isLoading?: boolean;
  onCancel?: () => void;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  confirmDisabled?: boolean;
  fullWidth?: boolean;
  minHeight?: string;
}

export const BaseModal: React.FC<BaseModalProps> = ({
  open,
  onClose,
  title,
  children,
  actions,
  maxWidth = 'md',
  disableBackdropClick = true,
  isLoading = false,
  onCancel,
  onConfirm,
  confirmText,
  cancelText,
  confirmDisabled = false,
  fullWidth = true,
  minHeight = '60vh',
}) => {
  const { t } = useTranslation();

  const defaultActions = (onCancel || onConfirm) && (
    <>
      {onCancel && (
        <Button 
          onClick={onCancel} 
          variant="outlined" 
          disabled={isLoading}
          sx={{ textTransform: 'none' }}
        >
          {cancelText || t('common.cancel')}
        </Button>
      )}
      {onConfirm && (
        <Button
          onClick={onConfirm}
          variant="contained"
          disabled={isLoading || confirmDisabled}
          sx={{ textTransform: 'none', ml: 2 }}
          startIcon={isLoading ? <CircularProgress size={16} /> : undefined}
        >
          {isLoading ? t('common.loading') : (confirmText || t('common.confirm'))}
        </Button>
      )}
    </>
  );

  const handleCloseClick = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={disableBackdropClick ? () => {} : handleCloseClick}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: maxWidth === 'md' ? minHeight : 'auto',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
          fontSize: '1.5rem',
          fontWeight: 500,
        }}
      >
        {title}
        <IconButton
          onClick={handleCloseClick}
          disabled={isLoading}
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
        {children}
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        {actions || defaultActions}
      </DialogActions>
    </Dialog>
  );
};