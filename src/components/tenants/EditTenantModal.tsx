import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { TenantFormData } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField } from '../common/FormField';
import type { Tenant } from '../../types/tenant';

interface EditTenantModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (tenant: { id: string } & Omit<Tenant, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => void;
  tenant: Tenant | null;
}

const EditTenantModalComponent: React.FC<EditTenantModalProps> = ({ 
  open, 
  onClose, 
  onSave, 
  tenant 
}) => {
  const { t } = useTranslation();
  const { TenantFormSchema } = useValidationSchemas();
  
  const getDefaultValues = (tenant: Tenant | null): TenantFormData => {
    if (!tenant) {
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
        region: '',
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
      title: tenant.title || '',
      name: tenant.name || '',
      email: normalizeEmail(tenant.email),
      phone: normalizePhone(tenant.phone),
      address: tenant.address || '',
      address2: tenant.address2 || '',
      city: tenant.city || '',
      state: tenant.state || '',
      zip: normalizeZip(tenant.zip),
      country: tenant.country || '',
      region: tenant.region || '',
      additionalInfo: tenant.additionalInfo || '',
    };
  };

  const { control, formState: { isValid, errors }, reset, onSubmit, trigger } = useEntityForm<TenantFormData>({
    schema: TenantFormSchema,
    defaultValues: getDefaultValues(tenant),
    onSubmit: async (data: TenantFormData) => {
      if (!tenant) return;
      
      // For edit operations, include all fields (including empty ones) to allow clearing values
      // Note: title is required and should always have a value due to validation
      const tenantData = {
        id: tenant.id,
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
        region: data.region || '',
        additionalInfo: data.additionalInfo?.trim() || '',
      };
      
      onSave(tenantData);
      reset();
      onClose();
    },
  });

  // Reset form with tenant data when tenant changes or modal opens
  useEffect(() => {
    if (tenant && open) {
      const formData = getDefaultValues(tenant);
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
  }, [open, tenant, reset, trigger]);

  // Debug effect to help identify validation issues
  useEffect(() => {
    if (open && !isValid) {
      console.log('EditTenantModal: Form is not valid. Validation errors:', errors);
    }
  }, [open, isValid, errors]);

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!tenant) return null;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.tenants.editTenant')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid}
    >
      <FormSection title={t('pages.tenants.requiredInformation')}>
        <FormTextField
          control={control}
          name="title"
          label={t('pages.tenants.tenantTitle')}
          helperText={t('pages.tenants.titleHelperText')}
          required
        />
        <FormTextField
          control={control}
          name="name"
          label={t('pages.tenants.name')}
          helperText={t('pages.tenants.nameHelperText')}
        />
        <FormTextField
          control={control}
          name="email"
          label={t('pages.tenants.email')}
          helperText={t('pages.tenants.emailHelperText')}
          type="email"
        />
        <FormTextField
          control={control}
          name="phone"
          label={t('pages.tenants.phone')}
          helperText={t('pages.tenants.phoneHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.tenants.addressInformation')}>
        <FormTextField
          control={control}
          name="address"
          label={t('pages.tenants.address')}
          helperText={t('pages.tenants.addressHelperText')}
          fullWidth
        />
        <FormTextField
          control={control}
          name="address2"
          label={t('pages.tenants.address2')}
          helperText={t('pages.tenants.address2HelperText')}
          fullWidth
        />
        <FormTextField
          control={control}
          name="city"
          label={t('pages.tenants.city')}
          helperText={t('pages.tenants.cityHelperText')}
        />
        <FormTextField
          control={control}
          name="state"
          label={t('pages.tenants.state')}
          helperText={t('pages.tenants.stateHelperText')}
        />
        <FormTextField
          control={control}
          name="zip"
          label={t('pages.tenants.zip')}
          helperText={t('pages.tenants.zipHelperText')}
        />
        <FormTextField
          control={control}
          name="country"
          label={t('pages.tenants.country')}
          helperText={t('pages.tenants.countryHelperText')}
        />
        <FormTextField
          control={control}
          name="region"
          label={t('pages.tenants.region')}
          helperText={t('pages.tenants.regionHelperText')}
        />
      </FormSection>

      <FormSection title={t('pages.tenants.additionalInformation')}>
        <FormTextField
          control={control}
          name="additionalInfo"
          label={t('pages.tenants.additionalInfo')}
          helperText={t('pages.tenants.additionalInfoHelperText')}
          multiline
          rows={3}
          fullWidth
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditTenantModal = memo(EditTenantModalComponent);
EditTenantModal.displayName = 'EditTenantModal';