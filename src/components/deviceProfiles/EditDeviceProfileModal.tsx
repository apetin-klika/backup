import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSwitchField } from '../common/FormField';
import { transformForUpdate } from '../../utils/formDataTransformer';
import type { DeviceProfileFormData } from '../../hooks/useValidationSchemas';
import type { DeviceProfile } from '../../types/deviceProfile';

interface EditDeviceProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (deviceProfile: { id: string } & Omit<DeviceProfile, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => void;
  deviceProfile: DeviceProfile;
}

const EditDeviceProfileModalComponent: React.FC<EditDeviceProfileModalProps> = ({
  open,
  onClose,
  onSave,
  deviceProfile,
}) => {
  const { t } = useTranslation();
  const { showError } = useNotification();
  const { DeviceProfileFormSchema } = useValidationSchemas();

  const defaultValues: DeviceProfileFormData = {
    name: deviceProfile.name || '',
    description: deviceProfile.description || '',
    isDefault: deviceProfile.isDefault || false,
    profileData: deviceProfile.profileData ? JSON.stringify(deviceProfile.profileData, null, 2) : '',
  };

  const {
    control,
    formState: { isSubmitting, isValid },
    reset,
    trigger,
    onSubmit,
  } = useEntityForm({
    schema: DeviceProfileFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: DeviceProfileFormData) => {
      try {
        // Transform form data for update operation
        const deviceProfileData = transformForUpdate(data, ['name']);

        // Parse JSON profileData if provided
        if (deviceProfileData.profileData && typeof deviceProfileData.profileData === 'string') {
          try {
            deviceProfileData.profileData = JSON.parse(deviceProfileData.profileData);
          } catch (error) {
            console.error('Invalid JSON in profileData:', error);
            showError(t('validation.validJson'));
            return;
          }
        }

        onSave({ 
          id: deviceProfile.id, 
          name: deviceProfileData.name || deviceProfile.name,
          description: deviceProfileData.description,
          isDefault: deviceProfileData.isDefault,
          profileData: deviceProfileData.profileData,
        });
      } catch (error) {
        console.error('Failed to update device profile:', error);
        showError(t('pages.deviceProfiles.updateError'));
      }
    },
  });

  // Reset form with device profile data when modal opens
  useEffect(() => {
    if (deviceProfile && open) {
      const formData: DeviceProfileFormData = {
        name: deviceProfile.name || '',
        description: deviceProfile.description || '',
        isDefault: deviceProfile.isDefault || false,
        profileData: deviceProfile.profileData ? JSON.stringify(deviceProfile.profileData, null, 2) : '',
      };
      
      reset(formData, { 
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false
      });
      
      // Trigger validation after resetting to ensure form state is correct
      trigger();
    }
  }, [open, deviceProfile, reset, trigger]);

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.deviceProfiles.editDeviceProfile')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      confirmDisabled={!isValid}
      isLoading={isSubmitting}
    >
      <FormSection title={t('pages.deviceProfiles.requiredInformation')} columns={1}>
        <FormTextField
          name="name"
          label={t('pages.deviceProfiles.name')}
          control={control}
          required
          helperText={t('pages.deviceProfiles.nameHelperText')}
        />
        
        <FormSwitchField
          name="isDefault"
          label={t('pages.deviceProfiles.isDefault')}
          control={control}
        />
      </FormSection>

      <FormSection title="" columns={1}>
        <FormTextField
          name="description"
          label={t('pages.deviceProfiles.description')}
          control={control}
          multiline
          rows={3}
          helperText={t('pages.deviceProfiles.descriptionHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.deviceProfiles.profileInformation')} columns={1}>
        <FormTextField
          name="profileData"
          label={t('pages.deviceProfiles.profileData')}
          control={control}
          multiline
          rows={6}
          helperText={t('pages.deviceProfiles.profileDataHelperText')}
          placeholder={'{\n  "alarms": null\n}'}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditDeviceProfileModal = memo(EditDeviceProfileModalComponent);
EditDeviceProfileModal.displayName = 'EditDeviceProfileModal';