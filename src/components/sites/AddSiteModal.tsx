import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas, type SiteFormData } from '../../hooks/useValidationSchemas';
import { useRoleUtils } from '../../hooks/useRole';
import { useApiErrorNotification } from '../../hooks/useApiErrorNotification';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSearchableSelectField } from '../common/FormField';
import { useCreateSiteMutation } from '../../store/api';
import type { SiteCreateRequest } from '../../types/site';

interface AddSiteModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableCustomers: Array<{ id: string; title: string }>;
}

const AddSiteModalComponent: React.FC<AddSiteModalProps> = ({
  open,
  onClose,
  onSuccess,
  availableCustomers,
}) => {
  const { t } = useTranslation();
  const { showSuccess } = useNotification();
  const { handleError } = useApiErrorNotification('site');
  const { SiteFormSchema } = useValidationSchemas();
  const { isCustomerManager, customerId: currentUserCustomerId } = useRoleUtils();
  const [createSite, { isLoading }] = useCreateSiteMutation();

  // For CUSTOMER_MANAGER, use their customerId from auth token
  const defaultValues: SiteFormData = {
    name: '',
    customerId: isCustomerManager() ? currentUserCustomerId || '' : '',
    latitude: '',
    longitude: '',
    notes: '',
  };

  const {
    control,
    formState: { isSubmitting, isValid },
    reset,
    onSubmit,
  } = useEntityForm({
    schema: SiteFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: SiteFormData) => {
      try {
        // For CUSTOMER_MANAGER, use their customerId from auth token
        const customerId = isCustomerManager() ? currentUserCustomerId : data.customerId;
        
        if (!customerId) {
          handleError(new Error(t('validation.customerRequired')));
          return;
        }

        const siteData: SiteCreateRequest = {
          name: data.name,
          customerId,
          latitude: typeof data.latitude === 'string' ? parseFloat(data.latitude) : data.latitude,
          longitude: typeof data.longitude === 'string' ? parseFloat(data.longitude) : data.longitude,
          notes: data.notes || null,
        };

        await createSite(siteData).unwrap();
        showSuccess(t('pages.sites.siteAdded', { name: siteData.name }));
        handleClose();
        onSuccess?.();
      } catch (error: unknown) {
        console.error('Failed to save site:', error);
        handleError(error);
      }
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  // Prepare customer options
  const customerOptions = availableCustomers.map((customer) => ({
    value: customer.id,
    label: customer.title || t('common.untitledCustomer'),
  }));

  // CUSTOMER_MANAGER should not see customer select - their customerId is auto-populated
  const showCustomerSelect = !isCustomerManager();

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.sites.addSite')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.sites.addSite')}
      confirmDisabled={!isValid || (!isCustomerManager() && availableCustomers.length === 0)}
      isLoading={isLoading || isSubmitting}
      minHeight="auto"
    >
      <FormSection title={t('pages.sites.form.basicInformation')}>
        <FormTextField
          name="name"
          label={t('pages.sites.name')}
          control={control}
          required
          helperText={t('pages.sites.form.nameHelperText')}
        />

        {showCustomerSelect && (
          <FormSearchableSelectField
            name="customerId"
            label={t('pages.sites.customer')}
            control={control}
            required
            helperText={t('pages.sites.form.customerHelperText')}
            options={customerOptions}
          />
        )}
      </FormSection>

      <FormSection title={t('pages.sites.form.locationInformation')}>
        <FormTextField
          name="latitude"
          label={t('pages.sites.latitude')}
          control={control}
          required
          placeholder="29.7604"
          helperText={t('pages.sites.form.latitudeHelperText')}
        />

        <FormTextField
          name="longitude"
          label={t('pages.sites.longitude')}
          control={control}
          required
          placeholder="-95.3698"
          helperText={t('pages.sites.form.longitudeHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.sites.form.additionalInformation')}>
        <FormTextField
          name="notes"
          label={t('pages.sites.notes')}
          control={control}
          multiline
          rows={4}
          helperText={t('pages.sites.form.notesHelperText')}
        />
      </FormSection>
    </BaseModal>
  );
};

export const AddSiteModal = memo(AddSiteModalComponent);
AddSiteModal.displayName = 'AddSiteModal';
