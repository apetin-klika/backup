import React, { memo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  TextField,
  Box,
  Button,
  MenuItem,
  Typography,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useSaveDeviceMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';

interface AddDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void; // Optional callback for when device is successfully created
  availableCustomers: Array<{ id: string; title: string | null; name: string | null }>;
  availableDeviceProfiles: Array<{ id: string; name: string }>;
}

const AddDeviceModalComponent: React.FC<AddDeviceModalProps> = ({
  open,
  onClose,
  onSuccess,
  availableCustomers,
  availableDeviceProfiles,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [saveDevice, { isLoading: isSaving }] = useSaveDeviceMutation();

  const [formData, setFormData] = useState({
    name: '',
    label: '',
    type: 'unassigned',
    customerId: '',
    deviceProfileId: '',
    additionalInfo: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  // Set default device profile when availableDeviceProfiles changes
  React.useEffect(() => {
    const defaultProfile = availableDeviceProfiles.find(profile => profile.name === 'Default');
    if (defaultProfile && !formData.deviceProfileId) {
      setFormData(prev => ({
        ...prev,
        deviceProfileId: defaultProfile.id,
      }));
    }
  }, [availableDeviceProfiles, formData.deviceProfileId]);

  // Validation functions based on backend SaveDeviceSchema
  const validateField = (field: string, value: string): string => {
    switch (field) {
      case 'name':
        if (!value.trim()) {
          return t('validation.required');
        }
        if (value.trim().length < 3) {
          return t('validation.minLength', { min: 3 });
        }
        if (value.length > 255) {
          return t('validation.maxLength', { max: 255 });
        }
        return '';

      case 'label':
        if (value && value.length > 255) {
          return t('validation.maxLength', { max: 255 });
        }
        return '';

      case 'type':
        if (!value.trim()) {
          return t('validation.required');
        }
        if (value.length < 1 || value.length > 255) {
          return t('validation.minLength', { min: 1 }) + ' / ' + t('validation.maxLength', { max: 255 });
        }
        return '';

      case 'deviceProfileId':
        if (availableDeviceProfiles.length === 0) {
          return t('pages.devices.noDeviceProfiles');
        }
        if (!value.trim()) {
          return t('pages.devices.deviceProfileRequired');
        }
        return '';

      case 'customerId':
        // Optional field, but if provided should be valid UUID (we'll let backend validate UUID format)
        return '';

      case 'additionalInfo':
        // Optional field, no specific validation in schema
        return '';

      default:
        return '';
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate all fields
    Object.keys(formData).forEach((field) => {
      const error = validateField(field, formData[field as keyof typeof formData]);
      if (error) {
        newErrors[field] = error;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resetForm = () => {
    setFormData({
      name: '',
      label: '',
      type: 'unassigned',
      customerId: '',
      deviceProfileId: '',
      additionalInfo: '',
    });
    setErrors({});
    setTouched({});
  };

  const handleChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Mark field as touched
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: '',
      }));
    }
  };

  const handleBlur = (field: string) => () => {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }));

    // Validate field on blur
    const error = validateField(field, formData[field as keyof typeof formData]);
    setErrors((prev) => ({
      ...prev,
      [field]: error,
    }));
  };

  const handleSave = async () => {
    // Mark all fields as touched
    setTouched({
      name: true,
      label: true,
      type: true,
      customerId: true,
      deviceProfileId: true,
      additionalInfo: true,
    });

    if (!validateForm()) {
      return;
    }

    try {
      const deviceData = {
        name: formData.name.trim(),
        type: formData.type.trim(),
        // Only include optional fields if they have values
        ...(formData.label.trim() && { label: formData.label.trim() }),
        ...(formData.customerId && { customerId: formData.customerId }),
        ...(formData.deviceProfileId && { deviceProfileId: formData.deviceProfileId }),
        ...(formData.additionalInfo.trim() && { additionalInfo: formData.additionalInfo.trim() }),
      };

      await saveDevice(deviceData).unwrap();

      showSuccess(t('pages.devices.deviceAdded', { name: deviceData.name }));
      resetForm();
      onClose();

      // Call success callback if provided (e.g., to refetch devices)
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Failed to save device:', error);

      // Handle specific validation errors from backend
      if (error?.status === 400 && error?.data?.message) {
        showError(error.data.message);
      } else if (error?.status === 403) {
        showError(t('auth.errors.accessDenied'));
      } else {
        showError(t('pages.devices.saveError'));
      }
    }
  };

  const handleCancel = () => {
    resetForm();
    onClose();
  };

  const shouldShowError = (field: string): boolean => {
    return touched[field] && !!errors[field];
  };

  const getErrorText = (field: string): string => {
    return shouldShowError(field) ? errors[field] : '';
  };

  return (
    <Dialog
      open={open}
      onClose={() => {}} // Disable closing on backdrop click
      maxWidth="md"
      fullWidth
      disableRestoreFocus
      keepMounted
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: '60vh',
        },
      }}
    >
      <DialogTitle
        gutterBottom={false}
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
          fontSize: '1.5rem',
          fontWeight: 500,
        }}
      >
        {t('pages.devices.addDevice')}
        <IconButton
          onClick={handleCancel}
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
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('validation.required')} {t('pages.devices.addDeviceForm.requiredInformation')}
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              label={t('pages.devices.name')}
              value={formData.name}
              onChange={handleChange('name')}
              onBlur={handleBlur('name')}
              fullWidth
              variant="outlined"
              required
              error={shouldShowError('name')}
              helperText={getErrorText('name') || t('pages.devices.addDeviceForm.nameHelperText')}
            />
            <TextField
              label={t('pages.devices.label')}
              value={formData.label}
              onChange={handleChange('label')}
              onBlur={handleBlur('label')}
              fullWidth
              variant="outlined"
              error={shouldShowError('label')}
              helperText={getErrorText('label') || t('pages.devices.addDeviceForm.descriptionHelperText')}
            />
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              label={t('pages.devices.type')}
              value={formData.type}
              onChange={handleChange('type')}
              onBlur={handleBlur('type')}
              fullWidth
              variant="outlined"
              required
              error={shouldShowError('type')}
              helperText={getErrorText('type') || t('pages.devices.addDeviceForm.typeHelperText')}
            />
            <TextField
              select
              label={t('common.deviceProfile')}
              value={formData.deviceProfileId}
              onChange={handleChange('deviceProfileId')}
              onBlur={handleBlur('deviceProfileId')}
              fullWidth
              variant="outlined"
              required
              error={shouldShowError('deviceProfileId')}
              helperText={getErrorText('deviceProfileId') || t('pages.devices.addDeviceForm.deviceProfileHelperText')}
              disabled={availableDeviceProfiles.length === 0}
            >
              {availableDeviceProfiles.length === 0 ? (
                <MenuItem value="" disabled>
                  <em>{t('pages.devices.noDeviceProfiles')}</em>
                </MenuItem>
              ) : (
                availableDeviceProfiles.map((profile) => (
                  <MenuItem key={profile.id} value={profile.id}>
                    {profile.name}
                  </MenuItem>
                ))
              )}
            </TextField>
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('pages.devices.addDeviceForm.assignment')}
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              select
              label={t('pages.devices.customer')}
              value={formData.customerId}
              onChange={handleChange('customerId')}
              onBlur={handleBlur('customerId')}
              fullWidth
              variant="outlined"
              error={shouldShowError('customerId')}
              helperText={getErrorText('customerId') || t('pages.devices.addDeviceForm.customerHelperText')}
            >
              <MenuItem value="">
                <em>{t('pages.devices.addDeviceForm.unassigned')}</em>
              </MenuItem>
              {availableCustomers.map((customer) => (
                <MenuItem key={customer.id} value={customer.id}>
                  {/* Display customer title first, fallback to name, then default */}
                  {customer.title || customer.name || t('pages.devices.addDeviceForm.untitledCustomer')}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('pages.devices.addDeviceForm.additionalInformation')}
          </Typography>

          <TextField
            label={t('pages.devices.addDeviceForm.additionalInformation')}
            value={formData.additionalInfo}
            onChange={handleChange('additionalInfo')}
            onBlur={handleBlur('additionalInfo')}
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            error={shouldShowError('additionalInfo')}
            helperText={getErrorText('additionalInfo') || t('pages.devices.addDeviceForm.additionalInfoHelperText')}
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button onClick={handleCancel} variant="outlined" sx={{ textTransform: 'none' }}>
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={isSaving || availableDeviceProfiles.length === 0}
          sx={{ textTransform: 'none', ml: 2 }}
        >
          {isSaving ? t('common.loading') : t('pages.devices.addDevice')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const AddDeviceModal = memo(AddDeviceModalComponent);
AddDeviceModal.displayName = 'AddDeviceModal';
