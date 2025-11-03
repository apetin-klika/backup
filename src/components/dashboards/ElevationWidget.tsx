import { Card, CardContent, Typography, Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { BaseModal, ReadOnlyField } from '../common';
import { useCallback, useEffect, useState } from 'react';
import { FormTextField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { useNotification } from '../../hooks/useNotification';
import { useGetAttributesForDeviceQuery, useSaveDeviceAttributesMutation } from '../../store/api';
import { useParams } from 'react-router-dom';
import type { DeviceAttribute } from '../../types/telemetry';

export const ElevationWidget = () => {
  const { deviceId } = useParams<{ deviceId: string }>();
  const { t } = useTranslation();
  const { showError, showSuccess } = useNotification();
  const { ElevationFormSchema } = useValidationSchemas();
  const { data: attributesData } = useGetAttributesForDeviceQuery(
    {
      deviceId: deviceId || '',
      scope: 'CLIENT_SCOPE',
      keys: ['NAVD88'],
    },
    {
      skip: !deviceId,
      refetchOnMountOrArgChange: true,
    },
  );
  const [saveDeviceAttributes] = useSaveDeviceAttributesMutation();

  const getDefaultValues = (attributes?: DeviceAttribute[]) => ({
    elevation: attributes?.find((attr) => attr.key === 'NAVD88')?.value?.toString() || '',
  });
  const [dialogOpen, setDialogOpen] = useState(false);

  const {
    control,
    formState: { isSubmitting, isDirty },
    reset,
    onSubmit,
    trigger,
  } = useEntityForm({
    schema: ElevationFormSchema,
    defaultValues: getDefaultValues(attributesData),
    onSubmit: async (data: { elevation: string }) => {
      try {
        await saveDeviceAttributes({
          deviceId: deviceId || '',
          scope: 'CLIENT_SCOPE',
          attributes: {
            NAVD88: data.elevation,
          },
        }).unwrap();
        showSuccess(t('pages.dashboards.elevationForm.updateSuccess'));
        handleClose();
      } catch (error: any) {
        console.error('Failed to update elevation:', error);

        if (error?.status === 400 && error?.data?.message) {
          showError(t('common.errors.validationFailed'));
        } else if (error?.status === 403) {
          showError(t('auth.errors.accessDenied'));
        } else {
          showError(t('pages.dashboards.saveError'));
        }
      }
    },
  });

  useEffect(() => {
    if (attributesData && dialogOpen) {
      reset(getDefaultValues(attributesData), {
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false,
      });

      setTimeout(() => {
        trigger();
      }, 100);
    }
  }, [dialogOpen, attributesData, reset, trigger]);

  useEffect(() => {
    reset({
      elevation: '',
    });
  }, [reset]);

  const handleClose = useCallback(() => {
    reset();
    setDialogOpen(false);
  }, [reset]);

  const handleOpen = useCallback(() => {
    setDialogOpen(true);
  }, []);

  return (
    <>
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography gutterBottom variant="h5" component="div">
            {t('pages.dashboards.sensorData.elevation')}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'flex-end', minHeight: '80px' }}>
            <Button color="primary" variant="contained" sx={{ mb: 1, mr: 2, height: 48 }} onClick={handleOpen}>
              {t('pages.dashboards.elevationForm.title')}
            </Button>
            <Box sx={{ flexGrow: 1 }}>
              <ReadOnlyField
                sx={{ fontSize: '1rem' }}
                value={
                  getDefaultValues(attributesData)?.elevation
                    ? `${getDefaultValues(attributesData).elevation} ft`
                    : t('common.notAvailable')
                }
                variant="minimal"
              />
            </Box>
          </Box>
        </CardContent>
      </Card>
      {dialogOpen && (
        <BaseModal
          open={dialogOpen}
          onClose={handleClose}
          title={t('pages.dashboards.elevationForm.title')}
          onConfirm={onSubmit}
          onCancel={handleClose}
          isLoading={isSubmitting}
          confirmDisabled={!isDirty}
          fullWidth={false}
          minHeight="auto"
        >
          <FormTextField
            name="elevation"
            type="number"
            label=""
            control={control}
            required
            helperText={t('pages.dashboards.elevationForm.helperText')}
            fullWidth
          />
        </BaseModal>
      )}
    </>
  );
};
