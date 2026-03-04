import { Box, Button, Typography, Card, CardContent, Divider } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect } from 'react';
import { FormTextField, FormSwitchField, FormSection } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { useNotification } from '../../hooks/useNotification';
import { useSaveDeviceAttributesMutation } from '../../store/api';
import { useSaveTelemetryForDeviceMutation } from '../../store/api/telemetryApi';
import { useDeviceAttributes } from '../../hooks/useDeviceAttributes';
import type { DeviceSnapshot } from '../devices/map/utils';
import { parseFloatMetric } from '../../utils/parseFloatMetric';

interface DeviceSettingsFormProps {
  deviceId: string;
  snapshot?: DeviceSnapshot;
  deviceType: string | null;
}

interface DeviceSettingsFormData {
  externalDevice: boolean;
  volConstant?: string;
  elevation?: string;
  lat?: number;
  lon?: number;
  elev?: number;
}

export const DeviceSettingsForm: React.FC<DeviceSettingsFormProps> = ({ deviceId, snapshot, deviceType }) => {
  const { t } = useTranslation();
  const { showError, showSuccess } = useNotification();
  const { DeviceSettingsFormSchema } = useValidationSchemas();

  // Fetch current SHARED_SCOPE attributes for externalDevice, volConstant, and elevation (NAVD88)
  const { attributes: sharedAttributes, isLoading: isLoadingSharedAttributes } = useDeviceAttributes({
    deviceId,
    scope: 'SHARED_SCOPE',
    keys: ['externalDevice', 'volConstant', 'NAVD88'],
  });

  const [saveDeviceAttributes, { isLoading: isSavingAttributes }] = useSaveDeviceAttributesMutation();
  const [saveTelemetry, { isLoading: isSavingTelemetry }] = useSaveTelemetryForDeviceMutation();

  const isLoadingAttributes = isLoadingSharedAttributes;
  const isSaving = isSavingAttributes || isSavingTelemetry;

  const getDefaultValues = useCallback(
    (): DeviceSettingsFormData => ({
      externalDevice: sharedAttributes.externalDevice === true || sharedAttributes.externalDevice === 'true',
      volConstant: sharedAttributes.volConstant?.toString() || '0.01',
      elevation: sharedAttributes.NAVD88?.toString() || '',
      lat: parseFloatMetric(snapshot?.lat) || undefined,
      lon: parseFloatMetric(snapshot?.lon) || undefined,
      elev: parseFloatMetric(snapshot?.elev) || undefined,
    }),
    [sharedAttributes, snapshot],
  );

  const {
    control,
    formState: { isSubmitting, isDirty },
    reset,
    onSubmit,
    watch,
    setValue,
  } = useEntityForm({
    schema: DeviceSettingsFormSchema,
    defaultValues: getDefaultValues(),
    onSubmit: async (data: DeviceSettingsFormData) => {
      try {
        // Save SHARED_SCOPE attributes (externalDevice, volConstant, elevation)
        const sharedAttributesToSave: Record<string, unknown> = {
          externalDevice: data.externalDevice,
        };

        // Set volConstant to 0 if externalDevice is false, otherwise use the provided value
        if (!data.externalDevice) {
          sharedAttributesToSave.volConstant = 0;
        }

        const volConstantValue = parseFloatMetric(data.volConstant);

        if (volConstantValue !== null) {
          sharedAttributesToSave.volConstant = volConstantValue;
        }

        // Add elevation (NAVD88) if provided
        if (data.elevation && data.elevation.trim() !== '') {
          sharedAttributesToSave.NAVD88 = data.elevation;
        }

        await saveDeviceAttributes({
          deviceId,
          scope: 'SHARED_SCOPE',
          attributes: sharedAttributesToSave,
        }).unwrap();

        // Save telemetry data (manual GPS: lat, lon, elev)
        const telemetryToSave: Record<string, number> = {};
        if (data.lat != undefined) telemetryToSave.lat = data.lat;
        if (data.lon != undefined) telemetryToSave.lon = data.lon;
        if (data.elev != undefined) telemetryToSave.elev = data.elev;

        if (Object.keys(telemetryToSave).length > 0) {
          await saveTelemetry({
            deviceId,
            telemetry: telemetryToSave,
          }).unwrap();
        }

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

  // Reset form when attributes or snapshot are loaded
  useEffect(() => {
    if (!isLoadingAttributes && (sharedAttributes || snapshot)) {
      reset(getDefaultValues(), {
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
      });
    }
  }, [isLoadingAttributes, sharedAttributes, snapshot, reset, getDefaultValues]);

  // Watch externalDevice and clear volConstant when it's set to false
  const externalDevice = watch('externalDevice');
  useEffect(() => {
    if (externalDevice === false) {
      setValue('volConstant', '0', { shouldDirty: true });
    }
  }, [externalDevice, setValue]);

  const isAlert2Device = deviceType === 'ALERT2';

  return (
    <Card
      component="form"
      onSubmit={onSubmit}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        maxWidth: 600,
      }}
    >
      <CardContent>
        {!isAlert2Device && (
          <>
            <Typography variant="h6" gutterBottom>
              {t('pages.dashboards.settingsForm.rainfallSettings')}
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <FormSection columns={1}>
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
              />
            </FormSection>

            <Typography variant="h6" gutterBottom>
              {t('pages.dashboards.settingsForm.elevationSettings')}
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <FormSection columns={1}>
              <FormTextField
                name="elevation"
                type="number"
                label={t('pages.dashboards.settingsForm.elevation')}
                control={control}
                fullWidth
              />
            </FormSection>
          </>
        )}

        <Typography variant="h6" gutterBottom>
          {t('pages.dashboards.settingsForm.manualGpsSettings')}
        </Typography>
        <Divider sx={{ mb: 3 }} />
        <FormSection columns={1}>
          <FormTextField
            name="lat"
            type="number"
            label={t('pages.dashboards.sensorData.latitude')}
            control={control}
            fullWidth
          />
          <FormTextField
            name="lon"
            type="number"
            label={t('pages.dashboards.sensorData.longitude')}
            control={control}
            fullWidth
          />
          <FormTextField
            name="elev"
            type="number"
            label={t('pages.dashboards.settingsForm.elevation')}
            control={control}
            fullWidth
          />
        </FormSection>

        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Button type="submit" variant="contained" color="primary" disabled={!isDirty || isSubmitting || isSaving}>
            {t('common.save')}
          </Button>
          <Button variant="outlined" onClick={() => reset()} disabled={!isDirty || isSubmitting || isSaving}>
            {t('common.cancel')}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};
