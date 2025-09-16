import React, { memo, useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useCreateDashboardMutation, useUpdateDashboardMutation } from '../../store/api/dashboardsApi';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSelectField, FormSection } from '../common/FormField';
import type { DashboardFormData } from '../../schemas/validationSchemas';
import { useGetCustomersQuery, useGetDeviceProfileInfosQuery } from '../../store/api';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';

interface AddDashboardModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialValues?: (DashboardFormData & { id?: string }) | null;
}

const AddDashboardModalComponent: React.FC<AddDashboardModalProps> = ({ open, onClose, onSuccess, initialValues }) => {
  const { t } = useTranslation();
  const { DashboardFormSchema } = useValidationSchemas();
  const { showSuccess, showError } = useNotification();
  const [createDashboard, { isLoading: isSaving }] = useCreateDashboardMutation();
  const [updateDashboard, { isLoading: isUpdating }] = useUpdateDashboardMutation();

  const { data: { customers = [] } = {}, isLoading: isLoadingCustomers } = useGetCustomersQuery({});

  const { data: deviceProfiles = [], isLoading: isLoadingDeviceProfiles } = useGetDeviceProfileInfosQuery({
    limit: 100,
    page: 1,
  });

  const defaultValues: DashboardFormData = {
    description: '',
    title: '',
    assignedCustomers: [],
    deviceProfileId: '',
    ...initialValues,
  };

  const customerOptions = useMemo(
    () =>
      customers.map((customer) => ({
        value: customer.id,
        label: customer.title,
      })),
    [customers],
  );

  const deviceProfileOptions = useMemo(
    () =>
      deviceProfiles?.map((profile) => ({
        value: profile.id,
        label: profile.name || '',
      })),
    [deviceProfiles],
  );

  const isEditMode = Boolean(initialValues && initialValues.id);
  const modalTitle = isEditMode ? t('pages.dashboards.editDashboard') : t('pages.dashboards.addDashboard');
  const confirmText = isEditMode ? t('common.save') : t('common.add');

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
        const dashboardData = {
          title: data.title.trim(),
          description: data.description?.trim(),
          assignedCustomers: data.assignedCustomers,
          config: {
            filters: {
              deviceProfileId: data.deviceProfileId,
            },
          },
        };

        if (isEditMode && initialValues?.id) {
          await updateDashboard({ id: initialValues.id, dashboard: dashboardData }).unwrap();
          showSuccess(t('pages.dashboards.dashboardUpdated', { name: dashboardData.title }));
        } else {
          await createDashboard(dashboardData).unwrap();
          showSuccess(t('pages.dashboards.dashboardAdded', { name: dashboardData.title }));
        }
        handleClose();
        onSuccess?.();
        // Optionally, redirect here if needed
      } catch (error: any) {
        console.error('Failed to create dashboard:', error);

        if (error?.status === 400 && error?.data?.message) {
          showError(error.data.message);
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
      ...initialValues,
    });
  }, [reset, initialValues]);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={modalTitle}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={confirmText}
      confirmDisabled={false}
      isLoading={isSaving || isSubmitting || isUpdating}
    >
      <FormSection>
        <FormTextField
          name="title"
          label={t('pages.dashboards.title')}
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

        <FormSelectField
          name="assignedCustomers"
          label={t('pages.devices.customer')}
          control={control}
          helperText={t('pages.dashboards.addDashboardForm.customerHelperText')}
          options={customerOptions}
          emptyOptionLabel={t('pages.devices.addDeviceForm.unassigned')}
          loading={isLoadingCustomers}
          multiple={true}
          required={true}
        />

        <FormSelectField
          name="deviceProfileId"
          label={t('common.deviceProfile')}
          control={control}
          helperText={t('pages.devices.addDeviceForm.deviceProfileHelperText')}
          options={deviceProfileOptions}
          emptyOptionLabel={t('pages.devices.addDeviceForm.unassigned')}
          loading={isLoadingDeviceProfiles}
          required={true}
        />
      </FormSection>
    </BaseModal>
  );
};

export const AddDashboardModal = memo(AddDashboardModalComponent);
AddDashboardModal.displayName = 'AddDashboardModal';
