import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { TenantFormData } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField } from '../common/FormField';
import type { Tenant } from '../../types/tenant';

interface AddTenantModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (tenant: Omit<Tenant, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => void;
}

const AddTenantModalComponent: React.FC<AddTenantModalProps> = ({ open, onClose, onSave }) => {
  const { t } = useTranslation();
  const { TenantFormSchema } = useValidationSchemas();
  
  const { control, formState: { isValid }, reset, onSubmit } = useEntityForm<TenantFormData>({
    schema: TenantFormSchema,
    defaultValues: {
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
    },
    onSubmit: async (data: TenantFormData) => {
      // Only include fields that have actual values (non-empty strings)
      const tenantData: any = {};
      
      if (data.title?.trim()) tenantData.title = data.title.trim();
      if (data.name?.trim()) tenantData.name = data.name.trim();
      if (data.email?.trim()) tenantData.email = data.email.trim();
      if (data.phone?.trim()) tenantData.phone = data.phone.trim();
      if (data.address?.trim()) tenantData.address = data.address.trim();
      if (data.address2?.trim()) tenantData.address2 = data.address2.trim();
      if (data.city?.trim()) tenantData.city = data.city.trim();
      if (data.state?.trim()) tenantData.state = data.state.trim();
      if (data.zip?.trim()) tenantData.zip = data.zip.trim();
      if (data.country?.trim()) tenantData.country = data.country.trim();
      if (data.region?.trim()) tenantData.region = data.region.trim();
      if (data.additionalInfo?.trim()) tenantData.additionalInfo = data.additionalInfo.trim();
      
      onSave(tenantData);
      reset();
      onClose();
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.tenants.addTenant')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.tenants.addTenant')}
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

export const AddTenantModal = memo(AddTenantModalComponent);
AddTenantModal.displayName = 'AddTenantModal';
