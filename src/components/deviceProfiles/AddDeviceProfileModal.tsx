import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSwitchField } from '../common/FormField';
import { transformForCreate } from '../../utils/formDataTransformer';
import type { DeviceProfileFormData } from '../../hooks/useValidationSchemas';
import type { DeviceProfileCreateRequest } from '../../types/deviceProfile';

interface AddDeviceProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (deviceProfile: DeviceProfileCreateRequest) => void;
}

const AddDeviceProfileModalComponent: React.FC<AddDeviceProfileModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { DeviceProfileFormSchema } = useValidationSchemas();

  const defaultValues: DeviceProfileFormData = {
    name: '',
    description: '',
    isDefault: false,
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
        const deviceProfileData = transformForCreate(data, ['name']) as DeviceProfileCreateRequest;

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

        onSave(deviceProfileData);
        showSuccess(t('pages.deviceProfiles.deviceProfileAdded', { name: deviceProfileData.name }));
        handleClose();
      } catch (error) {
        console.error('Failed to save device profile:', error);
        showError(t('pages.deviceProfiles.addError'));
      }
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  // Validate form is complete - name is required
  const formValues = watch();
  const isFormValid = formValues.name;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.deviceProfiles.addDeviceProfile')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.deviceProfiles.addDeviceProfile')}
      confirmDisabled={!isFormValid}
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

export const AddDeviceProfileModal = memo(AddDeviceProfileModalComponent);
AddDeviceProfileModal.displayName = 'AddDeviceProfileModal';