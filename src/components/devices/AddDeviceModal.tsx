import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSaveDeviceMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSelectField, FormSection } from '../common/FormField';
import type { DeviceFormData } from '../../hooks/useValidationSchemas';

interface AddDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableCustomers: Array<{ id: string; title: string }>;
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
  const { DeviceFormSchema } = useValidationSchemas();
  const [saveDevice, { isLoading: isSaving }] = useSaveDeviceMutation();

  const defaultValues: DeviceFormData = {
    name: '',
    label: '',
    type: 'unassigned',
    customerId: '',
    deviceProfileId: '',
    additionalInfo: '',
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
    setValue,
    watch,
    onSubmit,
  } = useEntityForm({
    schema: DeviceFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: DeviceFormData) => {
      try {
        const deviceData: DeviceFormData = {
          name: data.name.trim(),
          type: data.type.trim(),
          deviceProfileId: data.deviceProfileId,
        };
        
        // Only include optional fields if they have values
        if (data.label?.trim()) deviceData.label = data.label.trim();
        if (data.customerId) deviceData.customerId = data.customerId;
        if (data.additionalInfo?.trim()) deviceData.additionalInfo = data.additionalInfo.trim();

        await saveDevice(deviceData).unwrap();
        
        showSuccess(t('pages.devices.deviceAdded', { name: deviceData.name }));
        handleClose();
        onSuccess?.();
      } catch (error: any) {
        console.error('Failed to save device:', error);
        
        if (error?.status === 400 && error?.data?.message) {
          showError(error.data.message);
        } else if (error?.status === 403) {
          showError(t('auth.errors.accessDenied'));
        } else {
          showError(t('pages.devices.saveError'));
        }
      }
    },
  });

  // Set default device profile when availableDeviceProfiles changes
  useEffect(() => {
    const defaultProfile = availableDeviceProfiles.find(profile => profile.name === 'Default');
    if (defaultProfile && !watch('deviceProfileId') && open) {
      setValue('deviceProfileId', defaultProfile.id);
    }
  }, [availableDeviceProfiles, watch, setValue, open]);

  const handleClose = () => {
    reset();
    onClose();
  };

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
      title={t('pages.devices.addDevice')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.devices.addDevice')}
      confirmDisabled={availableDeviceProfiles.length === 0}
      isLoading={isSaving || isSubmitting}
    >
      <FormSection 
        title={`${t('validation.required')} ${t('pages.devices.addDeviceForm.requiredInformation')}`}
      >
        <FormTextField
          name="name"
          label={t('pages.devices.name')}
          control={control}
          required
          helperText={t('pages.devices.addDeviceForm.nameHelperText')}
        />
        
        <FormTextField
          name="label"
          label={t('pages.devices.label')}
          control={control}
          helperText={t('pages.devices.addDeviceForm.descriptionHelperText')}
        />
        
        <FormTextField
          name="type"
          label={t('pages.devices.type')}
          control={control}
          required
          helperText={t('pages.devices.addDeviceForm.typeHelperText')}
        />
        
        <FormSelectField
          name="deviceProfileId"
          label={t('common.deviceProfile')}
          control={control}
          required
          disabled={availableDeviceProfiles.length === 0}
          helperText={t('pages.devices.addDeviceForm.deviceProfileHelperText')}
          options={deviceProfileOptions}
          emptyOptionLabel={t('pages.devices.noDeviceProfiles')}
        />
      </FormSection>

      <FormSection 
        title={t('pages.devices.addDeviceForm.assignment')} 
        columns={1}
      >
        <FormSelectField
          name="customerId"
          label={t('pages.devices.customer')}
          control={control}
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
          name="additionalInfo"
          label={t('pages.devices.addDeviceForm.additionalInformation')}
          control={control}
          multiline
          rows={3}
          helperText={t('pages.devices.addDeviceForm.additionalInfoHelperText')}
        />
      </FormSection>
    </BaseModal>
  );
};

export const AddDeviceModal = memo(AddDeviceModalComponent);
AddDeviceModal.displayName = 'AddDeviceModal';
