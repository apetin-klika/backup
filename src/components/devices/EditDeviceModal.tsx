import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { DeviceFormData } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField, FormSelectField } from '../common/FormField';
import type { Device } from '../../types/device';

interface EditDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (device: { id: string; name: string; label?: string | null; type?: string | null; deviceProfileId?: string; customerId?: string | null; additionalInfo?: string | null }) => void;
  device: Device | null;
  availableCustomers: Array<{ id: string; title: string }>;
  availableDeviceProfiles: Array<{ id: string; name: string }>;
}

const EditDeviceModalComponent: React.FC<EditDeviceModalProps> = ({ 
  open, 
  onClose, 
  onSave, 
  device,
  availableCustomers,
  availableDeviceProfiles
}) => {
  const { t } = useTranslation();
  const { DeviceFormSchema } = useValidationSchemas();
  
  const getDefaultValues = (device: Device | null): DeviceFormData => {
    if (!device) {
      return {
        name: '',
        label: '',
        type: 'unassigned',
        customerId: '',
        deviceProfileId: '',
        additionalInfo: '',
      };
    }
    
    return {
      name: device.name || '',
      label: device.label || '',
      type: device.type || 'unassigned',
      customerId: device.customerId || '',
      deviceProfileId: device.deviceProfileId || '',
      additionalInfo: device.additionalInfo || '',
    };
  };

  const { control, formState: { isValid, errors }, reset, onSubmit, trigger, setValue, watch } = useEntityForm<DeviceFormData>({
    schema: DeviceFormSchema,
    defaultValues: getDefaultValues(device),
    onSubmit: async (data: DeviceFormData) => {
      if (!device) return;
      
      // For edit operations, include all fields (including empty ones) to allow clearing values
      // Note: name, type, and deviceProfileId are required and should always have values due to validation
      const deviceData = {
        id: device.id,
        name: data.name?.trim() || '',
        label: data.label?.trim() || '',
        type: data.type?.trim() || '',
        customerId: data.customerId || '',
        deviceProfileId: data.deviceProfileId || '',
        additionalInfo: data.additionalInfo?.trim() || '',
      };
      
      onSave(deviceData);
      reset();
      onClose();
    },
  });

  // Reset form with device data when device changes or modal opens
  useEffect(() => {
    if (device && open) {
      const formData = getDefaultValues(device);
      reset(formData, { 
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false
      });
      
      // Trigger validation after resetting to ensure form state is correct
      setTimeout(() => {
        trigger();
      }, 100);
    }
  }, [open, device, reset, trigger]);

  // Set default device profile when availableDeviceProfiles changes (if no profile is set)
  useEffect(() => {
    const defaultProfile = availableDeviceProfiles.find(profile => profile.name === 'Default');
    if (defaultProfile && !watch('deviceProfileId') && open && device) {
      setValue('deviceProfileId', defaultProfile.id);
    }
  }, [availableDeviceProfiles, watch, setValue, open, device]);

  // Debug effect to help identify validation issues
  useEffect(() => {
    if (open && !isValid) {
      console.log('EditDeviceModal: Form is not valid. Validation errors:', errors);
    }
  }, [open, isValid, errors]);

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!device) return null;

  // Prepare customer options
  const customerOptions = availableCustomers.map(customer => ({
    value: customer.id,
    label: customer.title || t('pages.devices.addDeviceForm.untitledCustomer'),
  }));

  // Prepare device profile options
  const deviceProfileOptions = availableDeviceProfiles.map(profile => ({
    value: profile.id,
    label: profile.name,
  }));

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.devices.editDevice')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid || availableDeviceProfiles.length === 0}
    >
      <FormSection 
        title={`${t('validation.required')} ${t('pages.devices.addDeviceForm.requiredInformation')}`}
      >
        <FormTextField
          control={control}
          name="name"
          label={t('pages.devices.name')}
          helperText={t('pages.devices.addDeviceForm.nameHelperText')}
          required
        />
        
        <FormTextField
          control={control}
          name="label"
          label={t('pages.devices.label')}
          helperText={t('pages.devices.addDeviceForm.descriptionHelperText')}
        />
        
        <FormTextField
          control={control}
          name="type"
          label={t('pages.devices.type')}
          helperText={t('pages.devices.addDeviceForm.typeHelperText')}
          required
        />
        
        <FormSelectField
          control={control}
          name="deviceProfileId"
          label={t('common.deviceProfile')}
          disabled={availableDeviceProfiles.length === 0}
          helperText={t('pages.devices.addDeviceForm.deviceProfileHelperText')}
          options={deviceProfileOptions}
          emptyOptionLabel={t('pages.devices.noDeviceProfiles')}
          required
        />
      </FormSection>

      <FormSection 
        title={t('pages.devices.addDeviceForm.assignment')} 
        columns={1}
      >
        <FormSelectField
          control={control}
          name="customerId"
          label={t('pages.devices.customer')}
          helperText={t('pages.devices.addDeviceForm.customerHelperText')}
          options={customerOptions}
          emptyOptionLabel={t('pages.devices.addDeviceForm.unassigned')}
        />
      </FormSection>

      <FormSection 
        title={t('pages.devices.addDeviceForm.additionalInformation')} 
        columns={1}
      >
        <FormTextField
          control={control}
          name="additionalInfo"
          label={t('pages.devices.addDeviceForm.additionalInformation')}
          helperText={t('pages.devices.addDeviceForm.additionalInfoHelperText')}
          multiline
          rows={3}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditDeviceModal = memo(EditDeviceModalComponent);
EditDeviceModal.displayName = 'EditDeviceModal';