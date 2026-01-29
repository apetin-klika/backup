import React, { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas, type SiteFormData } from '../../hooks/useValidationSchemas';
import { useApiErrorNotification } from '../../hooks/useApiErrorNotification';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection } from '../common/FormField';
import { useUpdateSiteMutation } from '../../store/api';
import type { Site, SiteUpdateRequest } from '../../types/site';

interface EditSiteModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (updatedSite: Site) => void;
  site: Site | null;
}

const EditSiteModalComponent: React.FC<EditSiteModalProps> = ({
  open,
  onClose,
  onSuccess,
  site,
}) => {
  const { t } = useTranslation();
  const { showSuccess } = useNotification();
  const { handleError } = useApiErrorNotification('site');
  const { SiteFormSchema } = useValidationSchemas();
  const [updateSite, { isLoading }] = useUpdateSiteMutation();

  const getDefaultValues = (site: Site | null): SiteFormData => {
    if (!site) {
      return {
        name: '',
        customerId: '',
        latitude: '',
        longitude: '',
        notes: '',
      };
    }
    return {
      name: site.name,
      customerId: site.customerId,
      latitude: site.latitude?.toString() || '',
      longitude: site.longitude?.toString() || '',
      notes: site.notes || '',
    };
  };

  const {
    control,
    formState: { isSubmitting, isValid },
    reset,
    onSubmit,
  } = useEntityForm({
    schema: SiteFormSchema,
    defaultValues: getDefaultValues(site),
    open,
    onSubmit: async (data: SiteFormData) => {
      if (!site) return;
      
      try {
        const siteData: { id: string } & SiteUpdateRequest = {
          id: site.id,
          name: data.name,
          latitude: typeof data.latitude === 'string' ? parseFloat(data.latitude) : data.latitude,
          longitude: typeof data.longitude === 'string' ? parseFloat(data.longitude) : data.longitude,
          notes: data.notes || null,
        };

        const result = await updateSite(siteData).unwrap();
        showSuccess(t('pages.sites.siteUpdated', { name: siteData.name }));
        handleClose();
        onSuccess?.(result);
      } catch (error: unknown) {
        console.error('Failed to update site:', error);
        handleError(error);
      }
    },
  });

  // Reset form when site changes or modal opens
  useEffect(() => {
    if (open && site) {
      reset(getDefaultValues(site));
    }
  }, [open, site, reset]);

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!site) return null;

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.sites.editSite')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      confirmDisabled={!isValid}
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

export const EditSiteModal = memo(EditSiteModalComponent);
EditSiteModal.displayName = 'EditSiteModal';
