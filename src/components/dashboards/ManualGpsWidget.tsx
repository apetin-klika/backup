import { Card, CardContent, Typography, Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { BaseModal, ReadOnlyField } from '../common';
import { useCallback, useEffect, useState } from 'react';
import { FormSection, FormTextField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { useNotification } from '../../hooks/useNotification';
import { useParams } from 'react-router-dom';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useSaveTelemetryForDeviceMutation } from '../../store/api/telemetryApi';
import { useRoleUtils } from '../../hooks/useRole';

interface ManualGpsWidgetProps {
  snapshot?: DeviceSnapshot;
}

export const ManualGpsWidget = ({ snapshot }: ManualGpsWidgetProps) => {
  const { deviceId } = useParams<{ deviceId: string }>();
  const { isCustomerUser } = useRoleUtils();
  const { t } = useTranslation();
  const { showError, showSuccess } = useNotification();
  const { ManualGpsFormSchema } = useValidationSchemas();

  const [saveTelemetry, { isLoading: saveInProgress }] = useSaveTelemetryForDeviceMutation();

  const getDefaultValues = (snapshot?: DeviceSnapshot) => ({
    elev: snapshot?.elev ? Number(snapshot.elev) : undefined,
    lon: snapshot?.lon ? Number(snapshot.lon) : undefined,
    lat: snapshot?.lat ? Number(snapshot.lat) : undefined,
  });
  const [dialogOpen, setDialogOpen] = useState(false);

  const {
    control,
    formState: { isSubmitting, isDirty },
    reset,
    onSubmit,
    trigger,
  } = useEntityForm({
    schema: ManualGpsFormSchema,
    defaultValues: getDefaultValues(snapshot),
    onSubmit: async (data: { elev?: number; lon?: number; lat?: number }) => {
      try {
        const payload: Record<string, number> = {};

        Object.keys(data).forEach((key) => {
          if (data[key as keyof typeof data] != undefined) {
            payload[key as keyof typeof data] = data[key as keyof typeof data] as number;
          }
        });

        await saveTelemetry({
          deviceId: deviceId || '',
          telemetry: payload,
        }).unwrap();
        showSuccess(t('pages.dashboards.manualGpsForm.updateSuccess'));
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
    if (snapshot && dialogOpen) {
      reset(getDefaultValues(snapshot), {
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
  }, [dialogOpen, snapshot, reset, trigger]);

  useEffect(() => {
    reset({
      elev: undefined,
      lat: undefined,
      lon: undefined,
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
            {t('pages.dashboards.sensorData.manualGPS')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gap: '20px',
              gridTemplateColumns: '160px repeat(auto-fit, minmax(110px, 1fr))',
              alignItems: 'flex-end',
              minHeight: '80px',
            }}
          >
            {!isCustomerUser() && (
              <Button color="primary" variant="contained" sx={{ mb: 1, height: 48 }} onClick={handleOpen}>
                {t('pages.dashboards.manualGpsForm.title')}
              </Button>
            )}
            <ReadOnlyField
              sx={{ fontSize: '1rem' }}
              label={t('pages.dashboards.sensorData.latitude')}
              value={getDefaultValues(snapshot)?.lat ? `${getDefaultValues(snapshot).lat}` : t('common.notAvailable')}
              variant="minimal"
            />
            <ReadOnlyField
              sx={{ fontSize: '1rem' }}
              label={t('pages.dashboards.sensorData.longitude')}
              value={getDefaultValues(snapshot)?.lon ? `${getDefaultValues(snapshot).lon}` : t('common.notAvailable')}
              variant="minimal"
            />
            <ReadOnlyField
              sx={{ fontSize: '1rem' }}
              label={t('pages.dashboards.sensorData.elevation')}
              value={
                getDefaultValues(snapshot)?.elev ? `${getDefaultValues(snapshot).elev} ft` : t('common.notAvailable')
              }
              variant="minimal"
            />
          </Box>
        </CardContent>
      </Card>
      {dialogOpen && (
        <BaseModal
          open={dialogOpen}
          onClose={handleClose}
          title={t('pages.dashboards.manualGpsForm.title')}
          onConfirm={onSubmit}
          onCancel={handleClose}
          isLoading={isSubmitting || saveInProgress}
          confirmDisabled={!isDirty}
          fullWidth={false}
          minHeight="auto"
        >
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
              label={t('pages.dashboards.sensorData.elevation')}
              control={control}
              fullWidth
            />
          </FormSection>
        </BaseModal>
      )}
    </>
  );
};
