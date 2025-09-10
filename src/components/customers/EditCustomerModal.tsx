import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { CustomerFormData } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField } from '../common/FormField';
import type { Customer } from '../../types/customer';

interface EditCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (customer: { id: string } & Omit<Customer, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => void;
  customer: Customer | null;
}

const EditCustomerModalComponent: React.FC<EditCustomerModalProps> = ({ 
  open, 
  onClose, 
  onSave, 
  customer 
}) => {
  const { t } = useTranslation();
  const { CustomerFormSchema } = useValidationSchemas();
  
  const getDefaultValues = (customer: Customer | null): CustomerFormData => {
    if (!customer) {
      return {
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
    }
    
    // Normalize data to handle potentially invalid values from the backend
    const normalizeEmail = (email?: string) => {
      if (!email || email.trim() === '') return '';
      // Basic email validation - if it doesn't look like an email, clear it
      return email.includes('@') ? email.trim() : '';
    };

    const normalizePhone = (phone?: string) => {
      if (!phone || phone.trim() === '') return '';
      // If phone doesn't start with + and contains only digits, spaces, and dashes, keep it
      // Otherwise, clear it to avoid validation errors
      const cleaned = phone.trim();
      return /^[\+]?[\d\s\-\(\)]+$/.test(cleaned) ? cleaned : '';
    };

    const normalizeZip = (zip?: string) => {
      if (!zip || zip.trim() === '') return '';
      // If zip contains only valid characters, keep it, otherwise clear it
      const cleaned = zip.trim();
      return /^[A-Za-z0-9\s\-]{3,10}$/.test(cleaned) ? cleaned : '';
    };
    
    return {
      title: customer.title || '',
      name: customer.name || '',
      email: normalizeEmail(customer.email),
      phone: normalizePhone(customer.phone),
      address: customer.address || '',
      address2: customer.address2 || '',
      city: customer.city || '',
      state: customer.state || '',
      zip: normalizeZip(customer.zip),
      country: customer.country || '',
      additionalInfo: customer.additionalInfo || '',
    };
  };

  const { control, formState: { isValid, errors }, reset, onSubmit, trigger } = useEntityForm<CustomerFormData>({
    schema: CustomerFormSchema,
    defaultValues: getDefaultValues(customer),
    onSubmit: async (data: CustomerFormData) => {
      if (!customer) return;
      
      // For edit operations, include all fields (including empty ones) to allow clearing values
      // Note: title is required and should always have a value due to validation
      const customerData = {
        id: customer.id,
        title: data.title?.trim() || '',
        name: data.name?.trim() || '',
        email: data.email?.trim() || '',
        phone: data.phone?.trim() || '',
        address: data.address?.trim() || '',
        address2: data.address2?.trim() || '',
        city: data.city?.trim() || '',
        state: data.state?.trim() || '',
        zip: data.zip?.trim() || '',
        country: data.country?.trim() || '',
        additionalInfo: data.additionalInfo?.trim() || '',
      };
      
      onSave(customerData);
      reset();
      onClose();
    },
  });

  // Reset form with customer data when customer changes or modal opens
  useEffect(() => {
    if (customer && open) {
      const formData = getDefaultValues(customer);
      reset(formData, { 
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false
      });
      
      // Trigger validation after resetting to ensure form state is correct
      setTimeout(() => {
        trigger();
      }, 100);
    }
  }, [open, customer, reset, trigger]);

  // Debug effect to help identify validation issues
  useEffect(() => {
    if (open && !isValid) {
      console.log('EditCustomerModal: Form is not valid. Validation errors:', errors);
    }
  }, [open, isValid, errors]);

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!customer) return null;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.customers.editCustomer')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid}
    >
      <FormSection title={t('pages.customers.requiredInformation')}>
        <FormTextField
          control={control}
          name="title"
          label={t('pages.customers.customerTitle')}
          helperText={t('pages.customers.titleHelperText')}
          required
        />
        <FormTextField
          control={control}
          name="name"
          label={t('pages.customers.name')}
          helperText={t('pages.customers.nameHelperText')}
        />
        <FormTextField
          control={control}
          name="email"
          label={t('pages.customers.email')}
          helperText={t('pages.customers.emailHelperText')}
          type="email"
        />
        <FormTextField
          control={control}
          name="phone"
          label={t('pages.customers.phone')}
          helperText={t('pages.customers.phoneHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.customers.addressInformation')}>
        <FormTextField
          control={control}
          name="address"
          label={t('pages.customers.address')}
          helperText={t('pages.customers.addressHelperText')}
          fullWidth
        />
        <FormTextField
          control={control}
          name="address2"
          label={t('pages.customers.address2')}
          helperText={t('pages.customers.address2HelperText')}
          fullWidth
        />
        <FormTextField
          control={control}
          name="city"
          label={t('pages.customers.city')}
          helperText={t('pages.customers.cityHelperText')}
        />
        <FormTextField
          control={control}
          name="state"
          label={t('pages.customers.state')}
          helperText={t('pages.customers.stateHelperText')}
        />
        <FormTextField
          control={control}
          name="zip"
          label={t('pages.customers.zip')}
          helperText={t('pages.customers.zipHelperText')}
        />
        <FormTextField
          control={control}
          name="country"
          label={t('pages.customers.country')}
          helperText={t('pages.customers.countryHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.customers.additionalInformation')}>
        <FormTextField
          control={control}
          name="additionalInfo"
          label={t('pages.customers.additionalInfo')}
          helperText={t('pages.customers.additionalInfoHelperText')}
          multiline
          rows={3}
          fullWidth
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditCustomerModal = memo(EditCustomerModalComponent);
EditCustomerModal.displayName = 'EditCustomerModal';