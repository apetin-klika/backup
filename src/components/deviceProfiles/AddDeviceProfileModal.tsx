import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection } from '../common/FormField';
import { transformForCreate } from '../../utils/formDataTransformer';
import type { DeviceProfileFormData } from '../../hooks/useValidationSchemas';
import type { DeviceProfileCreateRequest, DeviceProfile } from '../../types/deviceProfile';
import { useSaveDeviceProfileMutation } from '../../store/api/deviceProfilesApi';
import { hasProfileDataJsonValidationError } from '../../utils/apiErrorHandler';


interface AddDeviceProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (createdProfile: DeviceProfile) => void;
}

const AddDeviceProfileModalComponent: React.FC<AddDeviceProfileModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { DeviceProfileFormSchema } = useValidationSchemas();
  const [saveDeviceProfile, { isLoading: isSaving }] = useSaveDeviceProfileMutation();


  const defaultValues: DeviceProfileFormData = {
    name: '',
    type: 'AWARE',
    description: '',
    profileData: '',
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
    watch,
    onSubmit,
  } = useEntityForm({
    schema: DeviceProfileFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: DeviceProfileFormData) => {
      try {
        // Transform form data for create operation - omit empty fields except required ones
        const deviceProfileData = transformForCreate(data, ['name', 'type']) as DeviceProfileCreateRequest;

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
        const createdDeviceProfile = await saveDeviceProfile(deviceProfileData).unwrap();
        showSuccess(t('pages.deviceProfiles.deviceProfileAdded', { name: createdDeviceProfile.name }));
        onSuccess?.(createdDeviceProfile);
        handleClose();
      } catch (error) {
        const anyError = error as any;
        if (hasProfileDataJsonValidationError(anyError)) {
          showError(t('modals.deviceProfileDetails.profileDataJsonHasSemanticErrors'));
          return;
        }
    
        showError(t('pages.deviceProfiles.addError'));
      }
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  // Validate form is complete - name and type are required
  const formValues = watch();
  const isFormValid = formValues.name && formValues.type;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.deviceProfiles.addDeviceProfile')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.deviceProfiles.addDeviceProfile')}
      confirmDisabled={!isFormValid}
      isLoading={isSubmitting || isSaving}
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

export const AddDeviceProfileModal = memo(AddDeviceProfileModalComponent);
AddDeviceProfileModal.displayName = 'AddDeviceProfileModal';