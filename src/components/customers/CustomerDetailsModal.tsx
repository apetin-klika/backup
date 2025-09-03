import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Customer } from '../../types/customer';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';

interface CustomerDetailsModalProps {
  open: boolean;
  onClose: () => void;
  customer: Customer | null;
}

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  open,
  onClose,
  customer,
}) => {
  const { t } = useTranslation();

  if (!customer) return null;

  return (
    <BaseDetailsModal
      open={open}
      onClose={onClose}
      title={t('modals.customerDetails.title')}
    >
      {/* Basic Information */}
      <FieldSection title={t('modals.customerDetails.basicInformation')}>
        <GridLayout spacing={2}>
          <ReadOnlyField
            label={t('modals.customerDetails.title_field')}
            value={customer.title || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.customerDetails.name')}
            value={customer.name || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.customerDetails.email')}
            value={customer.email || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.customerDetails.phone')}
            value={customer.phone || ''}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Address Information */}
      <FieldSection title={t('modals.customerDetails.addressInformation')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ReadOnlyField
            label={t('modals.customerDetails.address')}
            value={customer.address || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.customerDetails.address2')}
            value={customer.address2 || ''}
            variant="minimal"
          />
          <GridLayout>
            <ReadOnlyField
              label={t('modals.customerDetails.city')}
              value={customer.city || ''}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.customerDetails.state')}
              value={customer.state || ''}
              variant="minimal"
            />
          </GridLayout>
          <GridLayout>
            <ReadOnlyField
              label={t('modals.customerDetails.zipCode')}
              value={customer.zip || ''}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.customerDetails.country')}
              value={customer.country || ''}
              variant="minimal"
            />
          </GridLayout>
        </div>
      </FieldSection>

      {/* Additional Information */}
      <FieldSection title={t('modals.customerDetails.additionalInformation')}>
        <ReadOnlyField
          label={t('modals.customerDetails.additionalInfo')}
          value={customer.additionalInfo || ''}
          multiline
          variant="minimal"
        />
      </FieldSection>

      {/* Metadata */}
      <MetadataSection
        id={customer.id}
        tenantId={customer.tenantId}
        searchText={customer.searchText || undefined}
        createdTime={customer.createdTime}
        updatedTime={customer.updatedTime}
      />
    </BaseDetailsModal>
  );
};
