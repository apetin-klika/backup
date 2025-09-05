import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection } from '../common/FormField';
import type { CustomerFormData } from '../../hooks/useValidationSchemas';
import type { CustomerCreateRequest } from '../../types/customer';

interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (customer: CustomerCreateRequest) => void;
}

const AddCustomerModalComponent: React.FC<AddCustomerModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { CustomerFormSchema } = useValidationSchemas();

  const defaultValues: CustomerFormData = {
    title: '',
    name: '',
    email: '',
    phone: '',
    address: '',
    address2: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    additionalInfo: '',
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
    watch,
    onSubmit,
  } = useEntityForm({
    schema: CustomerFormSchema,
    defaultValues,
    open,
    onSubmit: async (data: CustomerFormData) => {
      try {
        const customerData: CustomerCreateRequest = {
          // Always include title - required
          title: data.title.trim(),
        };

        // Only include fields that have actual values (non-empty strings)
        if (data.name?.trim()) customerData.name = data.name.trim();
        if (data.email?.trim()) customerData.email = data.email.trim();
        if (data.phone?.trim()) customerData.phone = data.phone.trim();
        if (data.address?.trim()) customerData.address = data.address.trim();
        if (data.address2?.trim()) customerData.address2 = data.address2.trim();
        if (data.city?.trim()) customerData.city = data.city.trim();
        if (data.state?.trim()) customerData.state = data.state.trim();
        if (data.zip?.trim()) customerData.zip = data.zip.trim();
        if (data.country?.trim()) customerData.country = data.country.trim();
        if (data.additionalInfo?.trim()) customerData.additionalInfo = data.additionalInfo.trim();

        onSave(customerData);
        showSuccess(t('pages.customers.customerAdded', { name: customerData.title || customerData.name }));
        handleClose();
      } catch (error) {
        console.error('Failed to save customer:', error);
        showError(t('pages.customers.saveError'));
      }
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  // Validate form is complete - title is now required
  const formValues = watch();
  const isFormValid = formValues.title;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.customers.addCustomer')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.customers.addCustomer')}
      confirmDisabled={!isFormValid}
      isLoading={isSubmitting}
    >
      <FormSection title={t('pages.customers.requiredInformation')}>
        <FormTextField
          name="title"
          label={t('pages.customers.customerTitle')}
          control={control}
          required
          helperText={t('pages.customers.titleHelperText')}
        />
        
        <FormTextField
          name="name"
          label={t('pages.customers.name')}
          control={control}
          helperText={t('pages.customers.nameHelperText')}
        />
        
        <FormTextField
          name="email"
          label={t('pages.customers.email')}
          control={control}
          type="email"
          helperText={t('pages.customers.emailHelperText')}
        />
        
        <FormTextField
          name="phone"
          label={t('pages.customers.phone')}
          control={control}
          helperText={t('pages.customers.phoneHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.customers.addressInformation')}>
        <FormTextField
          name="address"
          label={t('pages.customers.address')}
          control={control}
          helperText={t('pages.customers.addressHelperText')}
        />
        
        <FormTextField
          name="address2"
          label={t('pages.customers.address2')}
          control={control}
          helperText={t('pages.customers.address2HelperText')}
        />
        
        <FormTextField
          name="city"
          label={t('pages.customers.city')}
          control={control}
          helperText={t('pages.customers.cityHelperText')}
        />
        
        <FormTextField
          name="state"
          label={t('pages.customers.state')}
          control={control}
          helperText={t('pages.customers.stateHelperText')}
        />
        
        <FormTextField
          name="zip"
          label={t('pages.customers.zip')}
          control={control}
          helperText={t('pages.customers.zipHelperText')}
        />
        
        <FormTextField
          name="country"
          label={t('pages.customers.country')}
          control={control}
          helperText={t('pages.customers.countryHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.customers.additionalInformation')} columns={1}>
        <FormTextField
          name="additionalInfo"
          label={t('pages.customers.additionalInformation')}
          control={control}
          multiline
          rows={3}
          helperText={t('pages.customers.additionalInfoHelperText')}
        />
      </FormSection>
    </BaseModal>
  );
};

export const AddCustomerModal = memo(AddCustomerModalComponent);
AddCustomerModal.displayName = 'AddCustomerModal';
