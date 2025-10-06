import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSelectField, FormSection } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useNotification } from '../../hooks/useNotification';
import { useValidationSchemas, type AttributeFormData } from '../../hooks/useValidationSchemas';
import { useSaveDeviceAttributesMutation } from '../../store/api/telemetryApi';
import type { DeviceAttribute } from '../../types/telemetry';

interface EditAttributeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  deviceId: string;
  attribute: DeviceAttribute | null;
  currentScope: 'SERVER_SCOPE' | 'SHARED_SCOPE' | 'CLIENT_SCOPE';
}

const EditAttributeModalComponent: React.FC<EditAttributeModalProps> = ({
  open,
  onClose,
  onSuccess,
  deviceId,
  attribute,
  currentScope,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { AttributeFormSchema, attributeValueSchema } = useValidationSchemas();
  const [saveAttribute, { isLoading: isUpdating }] = useSaveDeviceAttributesMutation();

  // Format value for display
  const formatValue = (value: any): string => {
    if (typeof value === 'string') {
      return value;
    }
    return JSON.stringify(value, null, 2);
  };

  // Determine editable scope
  const getEditableScope = (): 'SERVER_SCOPE' | 'SHARED_SCOPE' => {
    if (currentScope === 'SERVER_SCOPE' || currentScope === 'SHARED_SCOPE') {
      return currentScope;
    }
    return 'SERVER_SCOPE'; // Default fallback
  };

  const defaultValues: AttributeFormData = {
    key: attribute?.key || '',
    value: attribute ? formatValue(attribute.value) : '',
    scope: getEditableScope(),
  };

  const {
    control,
    formState: { isSubmitting, isValid },
    reset,
    trigger,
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

        showSuccess(t('pages.deviceAttributes.updateAttributeSuccess', { key: data.key }));
        onSuccess?.();
        handleClose();
      } catch (error: any) {
        console.error('Failed to update attribute:', error);
        
        if (error?.status === 400 && error?.data?.message) {
          showError(error.data.message);
        } else if (error?.status === 403) {
          showError(t('pages.deviceAttributes.permissionDenied'));
        } else {
          showError(t('pages.deviceAttributes.updateAttributeError'));
        }
      }
    },
  });

  // Reset form when attribute or open state changes
  useEffect(() => {
    if (attribute && open) {
      const formData: AttributeFormData = {
        key: attribute.key,
        value: formatValue(attribute.value),
        scope: getEditableScope(),
      };

      reset(formData, {
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false,
      });

      // Trigger validation after resetting to ensure form is valid
      trigger();
    }
  }, [open, attribute, reset, trigger]);

  const handleClose = () => {
    if (!isSubmitting && !isUpdating) {
      reset();
      onClose();
    }
  };

  // Scope options - only show editable scopes
  const scopeOptions = [
    { value: 'SERVER_SCOPE', label: t('pages.deviceAttributes.serverScope') },
    { value: 'SHARED_SCOPE', label: t('pages.deviceAttributes.sharedScope') },
  ];

  // Check if CLIENT_SCOPE (read-only)
  const isReadOnlyScope = currentScope === 'CLIENT_SCOPE';

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.deviceAttributes.editAttribute')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      confirmDisabled={!isValid || isReadOnlyScope}
      isLoading={isSubmitting || isUpdating}
    >
      {isReadOnlyScope && (
        <FormSection title={t('pages.deviceAttributes.readOnlyWarning')} columns={1}>
          <div style={{ padding: '8px', backgroundColor: '#fff3cd', borderRadius: '4px', marginBottom: '16px' }}>
            {t('pages.deviceAttributes.clientScopeReadOnly')}
          </div>
        </FormSection>
      )}
      <FormSection title={t('pages.deviceAttributes.attributeDetails')} columns={1}>
        <FormTextField
          name="key"
          label={t('pages.deviceAttributes.attributeKey')}
          control={control}
          required
          disabled={isReadOnlyScope}
          helperText={t('pages.deviceAttributes.keyCannotBeChanged')}
        />
        <FormTextField
          name="value"
          label={t('pages.deviceAttributes.attributeValue')}
          control={control}
          required
          multiline
          rows={12}
          disabled={isReadOnlyScope}
          helperText={t('pages.deviceAttributes.valueHelperText')}
        />
        <FormSelectField
          name="scope"
          label={t('pages.deviceAttributes.scope')}
          control={control}
          options={scopeOptions}
          required
          disabled={isReadOnlyScope}
          helperText={t('pages.deviceAttributes.scopeHelperText')}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditAttributeModal = memo(EditAttributeModalComponent);
EditAttributeModal.displayName = 'EditAttributeModal';
