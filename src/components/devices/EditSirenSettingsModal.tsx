import React, { memo, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { Box, Switch, Typography } from '@mui/material';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import type { Device } from '../../types';
import { isHWWSDeviceData } from '../../types/device';
import { useRoleUtils } from '../../hooks/useRole';

export type SirenSettingsFormData = {
  sirenEnabled: boolean;
  sirenPrimaryHost: string;
  sirenPrimaryPort: string;
  sirenFailoverHost: string;
  sirenFailoverPort: string;
};

interface EditSirenSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (settings: SirenSettingsFormData) => void;
  device?: Device;
  saveInProgress?: boolean;
}

const EditSirenSettingsModalComponent: React.FC<EditSirenSettingsModalProps> = ({
  open,
  onClose,
  onSave,
  device,
  saveInProgress,
}) => {
  const { t } = useTranslation();
  const { isTenantAdmin } = useRoleUtils();

  const canConfigureIP = isTenantAdmin();

  const SirenSettingsSchema = useMemo(
    () =>
      z
        .object({
          sirenEnabled: z.boolean(),
          sirenPrimaryHost: z
            .string()
            .min(1, t('validation.primaryHostRequired'))
            .regex(
              /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
              t('validation.invalidIpAddress'),
            ),
          sirenPrimaryPort: z
            .string()
            .min(1, t('validation.primaryPortRequired'))
            .refine((val) => {
              const port = Number(val);
              return Number.isInteger(port) && port >= 1 && port <= 65535;
            }, t('validation.portRange')),
          sirenFailoverHost: z
            .string()
            .min(1, t('validation.failoverHostRequired'))
            .regex(
              /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
              t('validation.invalidIpAddress'),
            ),
          sirenFailoverPort: z
            .string()
            .min(1, t('validation.failoverPortRequired'))
            .refine((val) => {
              const port = Number(val);
              return Number.isInteger(port) && port >= 1 && port <= 65535;
            }, t('validation.portRange')),
        })
        .refine(
          (data) => {
            if (data.sirenEnabled) {
              return data.sirenPrimaryHost && data.sirenPrimaryPort && data.sirenFailoverHost && data.sirenFailoverPort;
            }
            return true;
          },
          {
            message: t('pages.devices.siren.validation.enabledRequiresConfig'),
            path: ['sirenEnabled'],
          },
        ),
    [t],
  );

  const settings: SirenSettingsFormData = useMemo(() => {
    const data = device?.data;
    const type = device?.type ?? null;
    const hwwsData = data && isHWWSDeviceData(data, type) ? data : null;
    
    return {
      sirenEnabled: hwwsData?.sirenEnabled ?? false,
      sirenPrimaryHost: hwwsData?.primaryHost ?? '',
      sirenPrimaryPort: hwwsData?.primaryPort?.toString() ?? '',
      sirenFailoverHost: hwwsData?.failoverHost ?? '',
      sirenFailoverPort: hwwsData?.failoverPort?.toString() ?? '',
    };
  }, [device?.data, device?.type]);

  const {
    control,
    formState: { isValid, errors },
    reset,
    onSubmit,
    trigger,
  } = useEntityForm<SirenSettingsFormData>({
    schema: SirenSettingsSchema,
    defaultValues: settings,
    onSubmit: async (data: SirenSettingsFormData) => {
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
      title={t('pages.devices.siren.editSettings')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid}
      isLoading={saveInProgress}
    >
      {/* Siren Enabled Toggle */}
      <FormSection title={t('pages.devices.siren.enabled')} columns={1}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {t('pages.devices.siren.enableSiren')}
            </Typography>
            <Controller
              name="sirenEnabled"
              control={control}
              render={({ field }) => (
                <Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />
              )}
            />
          </Box>
          {errors.sirenEnabled && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
              {errors.sirenEnabled.message}
            </Typography>
          )}
        </Box>
      </FormSection>

      {/* Primary Section */}
      <FormSection title={t('pages.devices.siren.primary')}>
        <FormTextField
          control={control}
          name="sirenPrimaryHost"
          label={t('pages.devices.siren.primaryHost')}
          helperText={t('pages.devices.siren.hostHelperText')}
          placeholder="192.168.0.10"
          required
          disabled={!canConfigureIP}
        />

        <FormTextField
          control={control}
          name="sirenPrimaryPort"
          label={t('pages.devices.siren.primaryPort')}
          helperText={t('pages.devices.siren.portHelperText')}
          placeholder="5000"
          type="number"
          required
          disabled={!canConfigureIP}
        />
      </FormSection>

      <FormSection title={t('pages.devices.siren.failover')}>
        <FormTextField
          control={control}
          name="sirenFailoverHost"
          label={t('pages.devices.siren.failoverHost')}
          helperText={t('pages.devices.siren.hostHelperText')}
          placeholder="192.168.0.11"
          required
          disabled={!canConfigureIP}
        />

        <FormTextField
          control={control}
          name="sirenFailoverPort"
          label={t('pages.devices.siren.failoverPort')}
          helperText={t('pages.devices.siren.portHelperText')}
          placeholder="5001"
          type="number"
          required
          disabled={!canConfigureIP}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditSirenSettingsModal = memo(EditSirenSettingsModalComponent);
EditSirenSettingsModal.displayName = 'EditSirenSettingsModal';
