import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect } from 'react';
import { FormTextField, FormSwitchField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { useNotification } from '../../hooks/useNotification';
import { useSaveDeviceAttributesMutation } from '../../store/api';
import { useDeviceAttributes } from '../../hooks/useDeviceAttributes';
import type { DeviceSnapshot } from '../devices/map/utils';

interface DeviceSettingsFormProps {
  deviceId: string;
  snapshot?: DeviceSnapshot;
}

interface DeviceSettingsFormData {
  externalDevice: boolean;
  volConstant?: string;
}

export const DeviceSettingsForm: React.FC<DeviceSettingsFormProps> = ({ deviceId }) => {
  const { t } = useTranslation();
  const { showError, showSuccess } = useNotification();
  const { DeviceSettingsFormSchema } = useValidationSchemas();
  
  // Fetch current SHARED_SCOPE attributes
  const { attributes, isLoading: isLoadingAttributes } = useDeviceAttributes({
    deviceId,
    scope: 'SHARED_SCOPE',
    keys: ['externalDevice', 'volConstant'],
  });

  const [saveDeviceAttributes, { isLoading: isSaving }] = useSaveDeviceAttributesMutation();

  const getDefaultValues = useCallback(
    (): DeviceSettingsFormData => ({
      externalDevice: attributes.externalDevice === true || attributes.externalDevice === 'true',
      volConstant: attributes.volConstant?.toString() || '',
    }),
    [attributes],
  );

  const {
    control,
    formState: { isSubmitting, isDirty },
    reset,
    onSubmit,
  } = useEntityForm({
    schema: DeviceSettingsFormSchema,
    defaultValues: getDefaultValues(),
    onSubmit: async (data: DeviceSettingsFormData) => {
      try {
        const attributesToSave: Record<string, any> = {
          externalDevice: data.externalDevice,
        };

        // Only include volConstant if it has a value
        if (data.volConstant && data.volConstant.trim() !== '') {
          attributesToSave.volConstant = parseFloat(data.volConstant);
        }

        await saveDeviceAttributes({
          deviceId,
          scope: 'SHARED_SCOPE',
          attributes: attributesToSave,
        }).unwrap();

        showSuccess(t('pages.dashboards.settingsForm.updateSuccess'));
        reset(data, {
          keepDefaultValues: false,
          keepDirty: false,
        });
      } catch (error: any) {
        console.error('Failed to update device settings:', error);

        if (error?.status === 400 && error?.data?.message) {
          showError(t('common.errors.validationFailed'));
        } else if (error?.status === 403) {
          showError(t('auth.errors.accessDenied'));
        } else {
          showError(t('pages.dashboards.settingsForm.updateError'));
        }
      }
    },
  });

  // Reset form when attributes are loaded
  useEffect(() => {
    if (!isLoadingAttributes && attributes) {
      reset(getDefaultValues(), {
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
      });
    }
  }, [isLoadingAttributes, attributes, reset, getDefaultValues]);

  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="h6" sx={{ mb: 3 }}>
        {t('pages.dashboards.settingsForm.title')}
      </Typography>

      <Box
        component="form"
        onSubmit={onSubmit}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          maxWidth: 600,
        }}
      >
        <FormSwitchField
          name="externalDevice"
          label={t('pages.dashboards.settingsForm.externalDevice')}
          control={control}
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: -2, mb: 2, ml: 7 }}>
          {t('pages.dashboards.settingsForm.externalDeviceHelperText')}
        </Typography>

        <FormTextField
          name="volConstant"
          label={t('pages.dashboards.settingsForm.volConstant')}
          control={control}
          type="number"
          helperText={t('pages.dashboards.settingsForm.volConstantHelperText')}
        />

        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={!isDirty || isSubmitting || isSaving}
          >
            {t('common.save')}
          </Button>
          <Button
            variant="outlined"
            onClick={() => reset()}
            disabled={!isDirty || isSubmitting || isSaving}
          >
            {t('common.cancel')}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};
