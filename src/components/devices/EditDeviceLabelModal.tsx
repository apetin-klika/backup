import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextField, Box } from '@mui/material';
import { BaseModal } from '../common/BaseModal';
import type { Device } from '../../types/device';

interface EditDeviceLabelModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (deviceId: string, label: string | null) => Promise<void>;
  device: Device | null;
}

export const EditDeviceLabelModal: React.FC<EditDeviceLabelModalProps> = ({ open, onClose, onSave, device }) => {
  const { t } = useTranslation();

  // Validation schema for device label (created inside component to access t function)
  const EditLabelSchema = z.object({
    label: z
      .string()
      .min(3, t('validation.labelMinLength'))
      .max(255, t('validation.labelMaxLength'))
      .nullable()
      .transform((val) => (val === '' ? null : val)),
  });

  type EditLabelFormData = z.infer<typeof EditLabelSchema>;

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<EditLabelFormData>({
    resolver: zodResolver(EditLabelSchema),
    mode: 'onChange',
    defaultValues: {
      label: device?.label || '',
    },
  });

  // Reset form when device changes or modal opens
  useEffect(() => {
    if (device && open) {
      reset({
        label: device.label || '',
      });
    }
  }, [device, open, reset]);

  const handleFormSubmit = async (data: EditLabelFormData) => {
    if (!device) return;

    try {
      await onSave(device.id, data.label);
      handleClose();
    } catch (error) {
      console.error('Failed to update device label:', error);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!device) return null;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.devices.editLabel')}
      onCancel={handleClose}
      onConfirm={handleSubmit(handleFormSubmit)}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid || isSubmitting}
      isLoading={isSubmitting}
      maxWidth="sm"
      minHeight="auto"
    >
      <Box component="form" noValidate>
        <Controller
          name="label"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              label={t('pages.devices.label')}
              error={!!errors.label}
              helperText={errors.label?.message || t('pages.devices.labelHelperText')}
              variant="outlined"
              margin="normal"
              autoFocus
            />
          )}
        />
      </Box>
    </BaseModal>
  );
};
