import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection } from '../common/FormField';
import { transformForUpdate } from '../../utils/formDataTransformer';
import type { DeviceProfileFormData } from '../../hooks/useValidationSchemas';
import type { DeviceProfile } from '../../types/deviceProfile';
import { useUpdateDeviceProfileMutation } from '../../store/api/deviceProfilesApi';
import { hasProfileDataJsonValidationError } from '../../utils/apiErrorHandler';

interface EditDeviceProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (deviceProfile: DeviceProfile) => void;
  deviceProfile: DeviceProfile;
}

const EditDeviceProfileModalComponent: React.FC<EditDeviceProfileModalProps> = ({
  open,
  onClose,
  onSuccess,
  deviceProfile,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { DeviceProfileFormSchema } = useValidationSchemas();
  const [updateDeviceProfile, { isLoading: isUpdating }] = useUpdateDeviceProfileMutation();

  const defaultValues: DeviceProfileFormData = {
    name: deviceProfile.name || '',
    type: deviceProfile.type || 'AWARE',
    description: deviceProfile.description || '',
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
        const deviceProfileData = transformForUpdate(data, ['name', 'type']);

        // Parse JSON profileData if provided
        if (deviceProfileData.profileData && typeof deviceProfileData.profileData === 'string') {
          try {
            deviceProfileData.profileData = JSON.parse(deviceProfileData.profileData);
          } catch (error) {
            showError(t('validation.validJson'));
            return;
          }
        }

        // Wait for the API call to complete
        const result = await updateDeviceProfile({ 
          id: deviceProfile.id, 
          name: deviceProfileData.name,
          ...deviceProfileData,
        }).unwrap();

        showSuccess(t('pages.deviceProfiles.deviceProfileUpdated', { name: result.name }));
        onSuccess?.(result);
        handleClose();
      } catch (error) {
        const anyError = error as any;
        if (hasProfileDataJsonValidationError(anyError)) {
          showError(t('modals.deviceProfileDetails.profileDataJsonHasSemanticErrors'));
          return;
        }
        
        showError(t('pages.deviceProfiles.updateError'));
      }
    },
  });

  // Reset form with device profile data when modal opens
  useEffect(() => {
    if (deviceProfile && open) {
      const formData: DeviceProfileFormData = {
        name: deviceProfile.name || '',
        type: deviceProfile.type || 'AWARE',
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
      isLoading={isSubmitting || isUpdating}
    >
      <FormSection title={t('pages.deviceProfiles.requiredInformation')} columns={1}>
        <FormTextField
          name="name"
          label={t('pages.deviceProfiles.name')}
          control={control}
          required
          helperText={t('pages.deviceProfiles.nameHelperText')}
        />
        <FormTextField
          name="type"
          label={t('pages.deviceProfiles.type')}
          control={control}
          required
          helperText={t('pages.deviceProfiles.typeHelperText')}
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