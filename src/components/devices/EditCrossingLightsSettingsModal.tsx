import React, { memo, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { Box, Switch, Typography } from '@mui/material';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import type { Device } from '../../types';
import { isLWCDeviceData } from '../../types/device';
import { useRoleUtils } from '../../hooks/useRole';

export type CrossingLightsSettingsFormData = {
  lightsEnabled: boolean;
  lightsPrimaryHost: string;
  lightsPrimaryPort: string;
  lightsFailoverHost: string;
  lightsFailoverPort: string;
};

interface EditCrossingLightsSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (settings: CrossingLightsSettingsFormData) => void;
  device?: Device;
  saveInProgress: boolean;
}

const EditCrossingLightsSettingsModalComponent: React.FC<EditCrossingLightsSettingsModalProps> = ({
  open,
  onClose,
  onSave,
  device,
  saveInProgress,
}) => {
  const { t } = useTranslation();
  const { isTenantAdmin } = useRoleUtils();

  const canConfigureIP = isTenantAdmin();

  const CrossingLightsSettingsSchema = useMemo(
    () =>
      z
        .object({
          lightsEnabled: z.boolean(),
          lightsPrimaryHost: z
            .string()
            .min(1, t('validation.primaryHostRequired'))
            .regex(
              /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
              t('validation.invalidIpAddress'),
            ),
          lightsPrimaryPort: z
            .string()
            .min(1, t('validation.primaryPortRequired'))
            .refine((val) => {
              const port = Number(val);
              return Number.isInteger(port) && port >= 1 && port <= 65535;
            }, t('validation.portRange')),
          lightsFailoverHost: z
            .string()
            .min(1, t('validation.failoverHostRequired'))
            .regex(
              /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
              t('validation.invalidIpAddress'),
            ),
          lightsFailoverPort: z
            .string()
            .min(1, t('validation.failoverPortRequired'))
            .refine((val) => {
              const port = Number(val);
              return Number.isInteger(port) && port >= 1 && port <= 65535;
            }, t('validation.portRange')),
        })
        .refine(
          (data) => {
            if (data.lightsEnabled) {
              return (
                data.lightsPrimaryHost && data.lightsPrimaryPort && data.lightsFailoverHost && data.lightsFailoverPort
              );
            }
            return true;
          },
          {
            message: t('pages.devices.crossingLights.validation.enabledRequiresConfig'),
            path: ['lightsEnabled'],
          },
        ),
    [t],
  );

  const settings: CrossingLightsSettingsFormData = useMemo(() => {
    const data = device?.data;
    const type = device?.type ?? null;
    const lwcData = data && isLWCDeviceData(data, type) ? data : null;
    
    return {
      lightsEnabled: lwcData?.lightsEnabled ?? false,
      lightsPrimaryHost: lwcData?.primaryHost ?? '',
      lightsPrimaryPort: lwcData?.primaryPort?.toString() ?? '',
      lightsFailoverHost: lwcData?.failoverHost ?? '',
      lightsFailoverPort: lwcData?.failoverPort?.toString() ?? '',
    };
  }, [device?.data, device?.type]);

  const {
    control,
    formState: { isValid, errors },
    reset,
    onSubmit,
    trigger,
  } = useEntityForm<CrossingLightsSettingsFormData>({
    schema: CrossingLightsSettingsSchema,
    defaultValues: settings,
    onSubmit: async (data: CrossingLightsSettingsFormData) => {
      onSave(data);
      reset();
      onClose();
    },
  });

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      reset(settings, {
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false,
      });

      // Trigger validation after resetting to ensure form state is correct
      setTimeout(() => {
        trigger();
      }, 100);
    }
  }, [open, settings, reset, trigger]);

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.devices.crossingLights.editSettings')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid}
      isLoading={saveInProgress}
    >
      {/* Lights Enabled Toggle */}
      <FormSection title={t('pages.devices.crossingLights.enabled')} columns={1}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {t('pages.devices.crossingLights.enableLights')}
            </Typography>
            <Controller
              name="lightsEnabled"
              control={control}
              render={({ field }) => (
                <Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />
              )}
            />
          </Box>
          {errors.lightsEnabled && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
              {errors.lightsEnabled.message}
            </Typography>
          )}
        </Box>
      </FormSection>

      {/* Primary Section */}
      <FormSection title={t('pages.devices.crossingLights.primary')}>
        <FormTextField
          control={control}
          name="lightsPrimaryHost"
          label={t('pages.devices.crossingLights.primaryHost')}
          helperText={t('pages.devices.crossingLights.hostHelperText')}
          placeholder="192.168.0.20"
          required
          disabled={!canConfigureIP}
        />

        <FormTextField
          control={control}
          name="lightsPrimaryPort"
          label={t('pages.devices.crossingLights.primaryPort')}
          helperText={t('pages.devices.crossingLights.portHelperText')}
          placeholder="6000"
          type="number"
          required
          disabled={!canConfigureIP}
        />
      </FormSection>

      {/* Failover Section */}
      <FormSection title={t('pages.devices.crossingLights.failover')}>
        <FormTextField
          control={control}
          name="lightsFailoverHost"
          label={t('pages.devices.crossingLights.failoverHost')}
          helperText={t('pages.devices.crossingLights.hostHelperText')}
          placeholder="192.168.0.21"
          required
          disabled={!canConfigureIP}
        />

        <FormTextField
          control={control}
          name="lightsFailoverPort"
          label={t('pages.devices.crossingLights.failoverPort')}
          helperText={t('pages.devices.crossingLights.portHelperText')}
          placeholder="6001"
          type="number"
          required
          disabled={!canConfigureIP}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditCrossingLightsSettingsModal = memo(EditCrossingLightsSettingsModalComponent);
EditCrossingLightsSettingsModal.displayName = 'EditCrossingLightsSettingsModal';
