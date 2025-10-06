import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSelectField, FormSection } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useNotification } from '../../hooks/useNotification';
import { useValidationSchemas, type AttributeFormData } from '../../hooks/useValidationSchemas';
import { useSaveDeviceAttributesMutation } from '../../store/api/telemetryApi';

interface AddAttributeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  deviceId: string;
  defaultScope?: 'SERVER_SCOPE' | 'SHARED_SCOPE';
}

const AddAttributeModalComponent: React.FC<AddAttributeModalProps> = ({
  open,
  onClose,
  onSuccess,
  deviceId,
  defaultScope = 'SERVER_SCOPE',
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { AttributeFormSchema, attributeValueSchema } = useValidationSchemas();
  const [saveAttribute, { isLoading: isSaving }] = useSaveDeviceAttributesMutation();

  const defaultValues: AttributeFormData = {
    key: '',
    value: '',
    scope: defaultScope,
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
    onSubmit,
  } = useEntityForm({
    schema: AttributeFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: AttributeFormData) => {
      try {
        // Parse the value - try to detect type based on backend's accepted types
        let parsedValue: any = data.value;
        
        // Try to parse as JSON for objects/arrays
        if (data.value.trim().startsWith('{') || data.value.trim().startsWith('[')) {
          try {
            const parsed = JSON.parse(data.value);
            // Validate against backend schema
            const result = attributeValueSchema.safeParse(parsed);
            if (result.success) {
              parsedValue = parsed;
            } else {
              throw new Error(t('pages.deviceAttributes.validation.invalidJsonFormat'));
            }
          } catch (error: any) {
            showError(error.message || t('pages.deviceAttributes.validation.invalidJsonFormat'));
            return;
          }
        } else if (data.value.toLowerCase() === 'true') {
          parsedValue = true;
        } else if (data.value.toLowerCase() === 'false') {
          parsedValue = false;
        } else if (!isNaN(Number(data.value)) && data.value.trim() !== '') {
          parsedValue = Number(data.value);
        }

        const attributes = {
          [data.key]: parsedValue,
        };

        await saveAttribute({
          deviceId,
          scope: data.scope,
          attributes,
        }).unwrap();

        showSuccess(t('pages.deviceAttributes.addAttributeSuccess', { key: data.key }));
        onSuccess?.();
        handleClose();
      } catch (error: any) {
        console.error('Failed to add attribute:', error);
        
        if (error?.status === 400 && error?.data?.message) {
          showError(error.data.message);
        } else if (error?.status === 403) {
          showError(t('pages.deviceAttributes.permissionDenied'));
        } else {
          showError(t('pages.deviceAttributes.addAttributeError'));
        }
      }
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  // Scope options
  const scopeOptions = [
    { value: 'SERVER_SCOPE', label: t('pages.deviceAttributes.serverScope') },
    { value: 'SHARED_SCOPE', label: t('pages.deviceAttributes.sharedScope') },
  ];

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.deviceAttributes.addAttribute')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.deviceAttributes.addAttribute')}
      isLoading={isSaving || isSubmitting}
      minHeight="auto"
    >
      <FormSection title={t('pages.deviceAttributes.attributeDetails')} columns={1}>
        <FormTextField
          name="key"
          label={t('pages.deviceAttributes.attributeKey')}
          control={control}
          required
          helperText={t('pages.deviceAttributes.keyHelperText')}
        />
        <FormTextField
          name="value"
          label={t('pages.deviceAttributes.attributeValue')}
          control={control}
          required
          multiline
          rows={12}
          helperText={t('pages.deviceAttributes.valueHelperText')}
        />
        <FormSelectField
          name="scope"
          label={t('pages.deviceAttributes.scope')}
          control={control}
          options={scopeOptions}
          required
          helperText={t('pages.deviceAttributes.scopeHelperText')}
        />
      </FormSection>
    </BaseModal>
  );
};

export const AddAttributeModal = memo(AddAttributeModalComponent);
AddAttributeModal.displayName = 'AddAttributeModal';
