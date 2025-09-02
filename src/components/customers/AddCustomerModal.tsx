import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { CustomerFormSchema } from '../../schemas/validationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSelectField, FormSection } from '../common/FormField';
import type { CustomerFormData } from '../../schemas/validationSchemas';
import type { Customer } from '../../types/customer';
import type { UserRole } from '../../types/auth';

interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (customer: Omit<Customer, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => void;
  availableTenants: Array<{ id: string; title: string }>;
  userRole?: UserRole;
  userTenantId?: string;
}

const AddCustomerModalComponent: React.FC<AddCustomerModalProps> = ({
  open,
  onClose,
  onSave,
  availableTenants,
  userRole = 'TENANT_ADMIN',
  userTenantId,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();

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
    tenantId: userRole === 'TENANT_ADMIN' ? userTenantId || '' : '',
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
        const customerData = {
          ...data,
          // Convert empty strings to null to match the database schema
          title: data.title || null,
          name: data.name || null,
          email: data.email || null,
          phone: data.phone || null,
          address: data.address || null,
          address2: data.address2 || null,
          city: data.city || null,
          state: data.state || null,
          zip: data.zip || null,
          country: data.country || null,
          additionalInfo: data.additionalInfo || null,
          tenantId: data.tenantId || '',
        };

        onSave(customerData as any); // Type assertion to handle the interface mismatch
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
  const isFormValid = formValues.tenantId && formValues.title;

  // Prepare tenant options
  const tenantOptions = availableTenants.map(tenant => ({
    value: tenant.id,
    label: tenant.title,
  }));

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
        {userRole === 'SYS_ADMIN' && (
          <FormSelectField
            name="tenantId"
            label={t('pages.customers.tenant')}
            control={control}
            required
            helperText={t('pages.customers.tenantHelperText')}
            options={tenantOptions}
            emptyOptionLabel={t('pages.customers.selectTenant')}
          />
        )}
        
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
