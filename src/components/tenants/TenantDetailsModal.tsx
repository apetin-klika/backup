import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import type { Tenant } from '../../types/tenant';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';
import { EditTenantModal } from './EditTenantModal';
import { useRole } from '../../hooks/useRole';

interface TenantDetailsModalProps {
  open: boolean;
  onClose: () => void;
  tenant: Tenant | null;
  onEdit?: (tenant: { id: string } & Omit<Tenant, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => void;
}

export const TenantDetailsModal: React.FC<TenantDetailsModalProps> = ({
  open,
  onClose,
  tenant,
  onEdit,
}) => {
  const { t } = useTranslation();
  const { canManageTenant } = useRole();
  const [editModalOpen, setEditModalOpen] = useState(false);

  if (!tenant) return null;

  const handleEditClick = () => {
    setEditModalOpen(true);
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSave = (updatedTenant: { id: string } & Omit<Tenant, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => {
    onEdit?.(updatedTenant);
    setEditModalOpen(false);
  };

  const actions = (onEdit && canManageTenant) ? (
    <IconButton
      onClick={handleEditClick}
      size="small"
      sx={{
        color: 'grey.500',
        '&:hover': {
          backgroundColor: 'grey.100',
          color: 'primary.main',
        },
      }}
      title={t('common.edit')}
    >
      <EditIcon fontSize="small" />
    </IconButton>
  ) : null;

  return (
    <>
      <BaseDetailsModal
        open={open}
        onClose={onClose}
        title={t('modals.tenantDetails.title')}
        actions={actions}
      >
      {/* Basic Information */}
      <FieldSection title={t('modals.tenantDetails.basicInformation')}>
        <GridLayout spacing={2}>
          <ReadOnlyField
            label={t('modals.tenantDetails.title_field')}
            value={tenant.title}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.tenantDetails.name')}
            value={tenant.name || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.tenantDetails.email')}
            value={tenant.email || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.tenantDetails.phone')}
            value={tenant.phone || ''}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Address Information */}
      <FieldSection title={t('modals.tenantDetails.addressInformation')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ReadOnlyField
            label={t('modals.tenantDetails.address')}
            value={tenant.address || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.tenantDetails.address2')}
            value={tenant.address2 || ''}
            variant="minimal"
          />
          <GridLayout>
            <ReadOnlyField
              label={t('modals.tenantDetails.city')}
              value={tenant.city || ''}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.tenantDetails.state')}
              value={tenant.state || ''}
              variant="minimal"
            />
          </GridLayout>
          <GridLayout columns={{ xs: '1fr', sm: '1fr 1fr 1fr' }}>
            <ReadOnlyField
              label={t('modals.tenantDetails.zipCode')}
              value={tenant.zip || ''}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.tenantDetails.country')}
              value={tenant.country || ''}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.tenantDetails.region')}
              value={tenant.region || ''}
              variant="minimal"
            />
          </GridLayout>
        </div>
      </FieldSection>

      {/* Additional Information */}
      <FieldSection title={t('modals.tenantDetails.additionalInformation')}>
        <ReadOnlyField
          label={t('modals.tenantDetails.additionalInfo')}
          value={tenant.additionalInfo || ''}
          multiline
          variant="minimal"
        />
      </FieldSection>

        {/* Metadata */}
        <MetadataSection
          id={tenant.id}
          searchText={tenant.searchText}
          createdTime={tenant.createdTime}
          updatedTime={tenant.updatedTime}
        />
      </BaseDetailsModal>

      <EditTenantModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSave={handleEditSave}
        tenant={tenant}
      />
    </>
  );
};
