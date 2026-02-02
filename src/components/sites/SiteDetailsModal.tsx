import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import type { Site } from '../../types/site';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';
import { EditSiteModal } from './EditSiteModal';
import { useRoleUtils } from '../../hooks/useRole';

interface SiteDetailsModalProps {
  open: boolean;
  onClose: () => void;
  site: Site | null;
  customerName?: string;
  onEditSuccess?: (updatedSite: Site) => void;
}

export const SiteDetailsModal: React.FC<SiteDetailsModalProps> = ({
  open,
  onClose,
  site,
  customerName,
  onEditSuccess,
}) => {
  const { t } = useTranslation();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Check if user can edit sites (TENANT_ADMIN or CUSTOMER_MANAGER)
  const canEditSites = isTenantAdmin() || isCustomerManager();

  if (!site) return null;

  const handleEditClick = () => {
    setEditModalOpen(true);
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSuccess = (updatedSite: Site) => {
    setEditModalOpen(false);
    onEditSuccess?.(updatedSite);
  };

  // Show edit button for users who can edit sites
  const actions = canEditSites ? (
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
        title={t('modals.siteDetails.title')}
        actions={actions}
        autoHeight
      >
      {/* Basic Information */}
      <FieldSection title={t('modals.siteDetails.basicInformation')}>
        <GridLayout spacing={2}>
          <ReadOnlyField
            label={t('modals.siteDetails.name')}
            value={site.name}
            variant="minimal"
          />
          {/* Only show Customer field for TENANT_ADMIN */}
          {isTenantAdmin() && (
            <ReadOnlyField
              label={t('modals.siteDetails.customer')}
              value={customerName || t('common.unassigned')}
              variant="minimal"
            />
          )}
        </GridLayout>
      </FieldSection>

      {/* Location Information */}
      <FieldSection title={t('modals.siteDetails.locationInformation')}>
        <GridLayout spacing={2}>
          <ReadOnlyField
            label={t('modals.siteDetails.latitude')}
            value={site.latitude?.toFixed(6) || ''}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.siteDetails.longitude')}
            value={site.longitude?.toFixed(6) || ''}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Notes */}
      {site.notes && (
        <FieldSection title={t('modals.siteDetails.notes')}>
          <ReadOnlyField
            label=""
            value={site.notes}
            variant="minimal"
          />
        </FieldSection>
      )}

      {/* Metadata */}
      <MetadataSection
        id={site.id}
        tenantId={site.tenantId}
        createdTime={site.createdTime}
        updatedTime={site.updatedTime}
      />
      </BaseDetailsModal>

      <EditSiteModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSuccess={handleEditSuccess}
        site={site}
      />
    </>
  );
};
