import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Typography,
  Box,
  TextField,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Close as CloseIcon, Save as SaveIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useUpdateUserProfileMutation } from '../../store/api/userApi';
import { useNotification } from '../../hooks/useNotification';
import { useBreakpoints } from '../../hooks/useBreakpoints';
import type { User } from '../../types/user';

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
}

interface FormData {
  firstName: string;
  lastName: string;
  phone: string;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({ open, onClose, user: user }) => {
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    phone: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const { t } = useTranslation();
  const { isMobile } = useBreakpoints();
  const notification = useNotification();
  const [updateUserProfile, { isLoading: isUpdating }] = useUpdateUserProfileMutation();

  // Initialize form data when profile changes
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setErrors({});
    }
  }, [open]);

  const validateField = (name: keyof FormData, value: string): string | undefined => {
    switch (name) {
      case 'firstName':
        if (!value.trim()) {
          return t('validation.required');
        }
        if (value.length > 255) {
          return t('validation.maxLength', { max: 255 });
        }
        break;
      case 'lastName':
        if (!value.trim()) {
          return t('validation.required');
        }
        if (value.length > 255) {
          return t('validation.maxLength', { max: 255 });
        }
        break;
      case 'phone':
        // Check if SMS notification is enabled for this user
        const hasSmsEnabled = user?.notificationChannels?.includes('sms');
        if (hasSmsEnabled && !value.trim()) {
          return t('pages.users.addUserForm.phoneRequiredForSms');
        }
        if (value && value.length > 255) {
          return t('validation.maxLength', { max: 255 });
        }
        // Basic phone validation - allow various formats
        if (value && !/^[\+]?[1-9][\d\s\-\(\)]{7,}$/.test(value.replace(/\s/g, ''))) {
          return t('validation.phone');
        }
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    Object.keys(formData).forEach((key) => {
      const fieldName = key as keyof FormData;
      const error = validateField(fieldName, formData[fieldName]);
      if (error) {
        newErrors[fieldName] = error;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof FormData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const handleSubmit = async () => {
    if (!validateForm() || !user) {
      return;
    }

    try {
      // Only send fields that have changed
      const updateData: { firstName?: string; lastName?: string; phone?: string } = {};

      if (formData.firstName !== (user.firstName || '')) {
        updateData.firstName = formData.firstName;
      }

      if (formData.lastName !== (user.lastName || '')) {
        updateData.lastName = formData.lastName;
      }

      if (formData.phone !== (user.phone || '')) {
        updateData.phone = formData.phone || undefined;
      }

      // If no changes, just close the modal
      if (Object.keys(updateData).length === 0) {
        notification.showInfo(t('profile.edit.noChanges'));
        onClose();
        return;
      }

      await updateUserProfile({
        userId: user.id,
        data: updateData,
      }).unwrap();

      notification.showSuccess(t('profile.edit.success'));
      onClose();
    } catch (error) {
      notification.showError(t('profile.edit.error'));
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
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
          {isMobile ? t('profile.edit.titleShort') : t('profile.edit.title')}
        </Typography>
        <IconButton
          onClick={onClose}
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
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Alert severity="info" sx={{ mb: 1 }}>
            {t('profile.edit.description')}
          </Alert>

          <TextField
            label={t('profile.edit.firstName')}
            value={formData.firstName}
            onChange={handleInputChange('firstName')}
            error={!!errors.firstName}
            helperText={errors.firstName}
            fullWidth
            required
            variant="outlined"
            inputProps={{ maxLength: 255 }}
          />

          <TextField
            label={t('profile.edit.lastName')}
            value={formData.lastName}
            onChange={handleInputChange('lastName')}
            error={!!errors.lastName}
            helperText={errors.lastName}
            fullWidth
            required
            variant="outlined"
            inputProps={{ maxLength: 255 }}
          />

          <TextField
            label={t('profile.edit.phone')}
            value={formData.phone}
            onChange={handleInputChange('phone')}
            error={!!errors.phone}
            helperText={errors.phone || t('profile.edit.phoneOptional')}
            fullWidth
            required={user?.notificationChannels?.includes('sms')}
            variant="outlined"
            inputProps={{ maxLength: 255 }}
            placeholder="+1 (555) 123-4567"
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 2, justifyContent: 'space-between' }}>
        <Button onClick={onClose} variant="outlined" sx={{ textTransform: 'none' }} disabled={isUpdating}>
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          startIcon={isUpdating ? <CircularProgress size={16} /> : <SaveIcon />}
          sx={{ textTransform: 'none' }}
          disabled={isUpdating}
        >
          {isUpdating ? t('profile.edit.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
