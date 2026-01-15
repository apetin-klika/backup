import React, { memo, useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSearchableSelectField } from '../common/FormField';
import type { DashboardFormData } from '../../schemas/validationSchemas';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { useCreateDashboardMutation } from '../../store/api/dashboardsApi';
import { DEVICE_TYPES } from '../../constants/deviceProfiles';
import type { SaveDashboardRequest } from '../../types/dashboard';

interface AddDashboardModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableCustomers?: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string }>;
}

const AddDashboardModalComponent: React.FC<AddDashboardModalProps> = ({
  open,
  onClose,
  onSuccess,
  availableCustomers = [],
  availableDeviceProfiles = [],
}) => {
  const { t } = useTranslation();
  const { DashboardFormSchema } = useValidationSchemas();
  const { showSuccess, showError } = useNotification();
  const [createDashboard, { isLoading: isSaving }] = useCreateDashboardMutation();

  const defaultValues: DashboardFormData = {
    description: '',
    title: '',
    assignedCustomers: [],
    deviceType: [],
    deviceProfileId: '',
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

  const modalTitle = t('pages.dashboards.addDashboard');
  const confirmText = t('common.add');

  const {
    control,
    formState: { isSubmitting },
    reset,
    onSubmit,
  } = useEntityForm({
    schema: DashboardFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: DashboardFormData) => {
      try {
        const dashboardData: SaveDashboardRequest = {
          title: data.title.trim(),
          description: data.description?.trim(),
          assignedCustomers: data.assignedCustomers,
          config: {
            filters: {
              deviceType: data.deviceType,
            },
          },
        };

        if (data.deviceProfileId) {
          dashboardData.config.filters.deviceProfileId = data.deviceProfileId;
        }

        await createDashboard(dashboardData).unwrap();
        showSuccess(t('pages.dashboards.dashboardAdded', { name: dashboardData.title }));
        handleClose();
        onSuccess?.();
        // Optionally, redirect here if needed
      } catch (error: any) {
        console.error('Failed to create dashboard:', error);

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
    reset({
      description: '',
      title: '',
      assignedCustomers: [],
      deviceProfileId: '',
    });
  }, [reset]);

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
      title={modalTitle}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={confirmText}
      confirmDisabled={false}
      isLoading={isSubmitting || isSaving}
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

export const AddDashboardModal = memo(AddDashboardModalComponent);
AddDashboardModal.displayName = 'AddDashboardModal';
