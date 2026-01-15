import React, { memo, useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type DashboardWithDeviceProfile } from '../../store/api/dashboardsApi';
import { useEntityForm } from '../../hooks/useEntityForm';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSearchableSelectField } from '../common/FormField';
import type { DashboardFormData } from '../../schemas/validationSchemas';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { EditDashboardModalProps } from './types';
import { DEVICE_TYPES } from '../../types/device';

const EditDashboardModalComponent: React.FC<EditDashboardModalProps> = ({
  open,
  onClose,
  onSave,
  dashboard,
  availableCustomers = [],
  availableDeviceProfiles = [],
}) => {
  const { t } = useTranslation();
  const { DashboardFormSchema } = useValidationSchemas();

  const getInitialValues = (
    dashboard: DashboardWithDeviceProfile | null | undefined,
  ): DashboardFormData & { id?: string } => {
    if (!dashboard) {
      return {
        description: '',
        title: '',
        assignedCustomers: [],
        deviceType: [],
        deviceProfileId: '',
      };
    }

    return {
      id: dashboard.id,
      title: dashboard.title,
      description: dashboard.description || '',
      assignedCustomers: (dashboard.assignedCustomers || []).map((c) => c.id),
      deviceType: dashboard.config?.filters.deviceType || [],
      deviceProfileId: dashboard.deviceProfile?.id || dashboard.config?.filters.deviceProfileId || '',
    };
  };

  const customerOptions = useMemo(
    () =>
      availableCustomers.map((customer) => ({
        value: customer.id,
        label: customer.title,
      })),
    [availableCustomers],
  );

  const deviceProfileOptions = useMemo(
    () =>
      availableDeviceProfiles.map((profile) => ({
        value: profile.id,
        label: profile.name,
      })),
    [availableDeviceProfiles],
  );

  const {
    control,
    formState: { isSubmitting },
    reset,
    onSubmit,
    trigger,
  } = useEntityForm({
    schema: DashboardFormSchema,
    defaultValues: getInitialValues(dashboard) || undefined,
    open,
    onSubmit: async (data: DashboardFormData) => {
      const dashboardData = {
        id: dashboard?.id || '',
        title: data.title.trim(),
        description: data.description?.trim(),
        assignedCustomers: data.assignedCustomers,
        deviceTypes: data.deviceType,
        deviceProfileId: data.deviceProfileId,
      };

      onSave(dashboardData);
      reset();
      handleClose();
    },
  });

  useEffect(() => {
    if (dashboard && open) {
      const formData = getInitialValues(dashboard);
      reset(formData, {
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
  }, [open, dashboard, reset, trigger]);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const deviceTypeOptions = [
    { value: DEVICE_TYPES.AWARE, label: t('pages.devices.deviceTypes.aware') },
    { value: DEVICE_TYPES.ALERT2, label: t('pages.devices.deviceTypes.alert2') },
    { value: DEVICE_TYPES.LWC, label: t('pages.devices.deviceTypes.lwc') },
    { value: DEVICE_TYPES.HWWS, label: t('pages.devices.deviceTypes.hwws') },
  ];

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.dashboards.editDashboard')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      confirmDisabled={false}
      isLoading={isSubmitting}
    >
      <FormSection>
        <FormTextField
          name="title"
          label={t('pages.dashboards.dashboardTitle')}
          control={control}
          required
          helperText={t('pages.dashboards.addDashboardForm.titleHelperText')}
        />
        <FormTextField
          name="description"
          label={t('pages.dashboards.description')}
          control={control}
          helperText={t('pages.dashboards.addDashboardForm.descriptionHelperText')}
        />

        <FormSearchableSelectField
          name="assignedCustomers"
          label={t('pages.dashboards.addDashboardForm.customerTitle')}
          control={control}
          helperText={t('pages.dashboards.addDashboardForm.customerHelperText')}
          options={customerOptions}
          multiple={true}
          required={true}
        />

        <FormSearchableSelectField
          name="deviceType"
          label={t('pages.devices.type')}
          control={control}
          multiple={true}
          required
          helperText={t('pages.devices.addDeviceForm.deviceTypeHelperText')}
          options={deviceTypeOptions}
        />

        <FormSearchableSelectField
          name="deviceProfileId"
          label={t('common.deviceProfile')}
          control={control}
          helperText={t('pages.devices.addDeviceForm.deviceProfileHelperText')}
          options={deviceProfileOptions}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditDashboardModal = memo(EditDashboardModalComponent);
EditDashboardModal.displayName = 'EditDashboardModal';
