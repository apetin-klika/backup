import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
// import { IconButton } from '@mui/material';
// import { Edit as EditIcon } from '@mui/icons-material';
import type { Customer } from '../../types/customer';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';
import { EditCustomerModal } from './EditCustomerModal';
// import { useRole } from '../../hooks/useRole';

interface CustomerDetailsModalProps {
  open: boolean;
  onClose: () => void;
  customer: Customer | null;
  onEdit?: (customer: { id: string } & Omit<Customer, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => void;
}

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  open,
  onClose,
  customer,
  onEdit,
}) => {
  const { t } = useTranslation();
  // const { canManageCustomers } = useRole();
  const [editModalOpen, setEditModalOpen] = useState(false);

  if (!customer) return null;

  // const handleEditClick = () => {
  //   setEditModalOpen(true);
  // };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSave = (updatedCustomer: { id: string } & Omit<Customer, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => {
    onEdit?.(updatedCustomer);
    setEditModalOpen(false);
  };

  // Temporarily hide edit button
  const actions = null;
  
  // const actions = (onEdit && canManageCustomers) ? (
  //   <IconButton
  //     onClick={handleEditClick}
  //     size="small"
  //     sx={{
  //       color: 'grey.500',
  //       '&:hover': {
  //         backgroundColor: 'grey.100',
  //         color: 'primary.main',
  //       },
  //     }}
  //     title={t('common.edit')}
  //   >
  //     <EditIcon fontSize="small" />
  //   </IconButton>
  // ) : null;

  return (
    <>
      <BaseDetailsModal
        open={open}
        onClose={onClose}
        title={t('modals.customerDetails.title')}
        actions={actions}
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

      <EditCustomerModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSave={handleEditSave}
        customer={customer}
      />
    </>
  );
};
