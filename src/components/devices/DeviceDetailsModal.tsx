import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import type { Device } from '../../types/device';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';
import { EditDeviceModal } from './EditDeviceModal';
import { useRole, useRoleUtils } from '../../hooks/useRole';

interface DeviceDetailsModalProps {
  open: boolean;
  onClose: () => void;
  device: Device | null;
  deviceProfileName?: string;
  customerName?: string;
  onEdit?: (device: { id: string; name: string; label?: string | null; type?: string | null; deviceProfileId?: string; customerId?: string | null; additionalInfo?: string | null }) => void;
  availableCustomers?: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string }>;
}

export const DeviceDetailsModal: React.FC<DeviceDetailsModalProps> = ({
  open,
  onClose,
  device,
  deviceProfileName,
  customerName,
  onEdit,
  availableCustomers = [],
  availableDeviceProfiles = [],
}) => {
  const { t } = useTranslation();
  const { canManageCustomers } = useRole();
  const { isCustomerUser, isCustomerManager } = useRoleUtils();
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Check if user is CUSTOMER_USER or CUSTOMER_MANAGER
  const isCustomerRole = isCustomerUser() || isCustomerManager();

  if (!device) return null;

  // Calculate current device profile name from available profiles
  const currentDeviceProfileName = device.deviceProfileId 
    ? availableDeviceProfiles.find(profile => profile.id === device.deviceProfileId)?.name || deviceProfileName || t('common.unknownProfile')
    : deviceProfileName || t('common.unknownProfile');

  // Calculate current customer name from available customers
  const currentCustomerName = device.customerId 
    ? availableCustomers.find(customer => customer.id === device.customerId)?.title || customerName || t('common.unassigned')
    : customerName || t('common.unassigned');

  const handleEditClick = () => {
    setEditModalOpen(true);
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSave = (updatedDevice: { id: string; name: string; label?: string | null; type?: string | null; deviceProfileId?: string; customerId?: string | null; additionalInfo?: string | null }) => {
    onEdit?.(updatedDevice);
    setEditModalOpen(false);
  };

  // Temporarily hide edit button
  // const actions = null;
  
  const actions = (onEdit && canManageCustomers && availableDeviceProfiles.length > 0) ? (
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
        title={t('modals.deviceDetails.title')}
        actions={actions}
      >
      {/* Device Information */}
      <FieldSection title={t('modals.deviceDetails.deviceInformation')}>
        <GridLayout spacing={2}>
          <ReadOnlyField 
            label={t('modals.deviceDetails.name')} 
            value={device.name}
            variant="minimal"
          />
          <ReadOnlyField 
            label={t('modals.deviceDetails.label')} 
            value={device.label || ''}
            variant="minimal"
          />
        </GridLayout>

        {/* Device Type as Chip */}
        <ReadOnlyField
          label={t('modals.deviceDetails.type')}
          value={device.type || 'Unknown Type'}
          type="chip"
        />

        {/* Hide Device Profile for CUSTOMER_USER and CUSTOMER_MANAGER */}
        {!isCustomerRole && (
          <ReadOnlyField
            label={t('modals.deviceDetails.deviceProfile')}
            value={currentDeviceProfileName}
            variant="minimal"
          />
        )}
      </FieldSection>

      {/* Hide Assignment Information for CUSTOMER_USER and CUSTOMER_MANAGER */}
      {!isCustomerRole && (
        <FieldSection title={t('modals.deviceDetails.assignmentInformation')}>
          <GridLayout>
            <ReadOnlyField
              label={t('modals.deviceDetails.customer')}
              value={currentCustomerName}
              variant="minimal"
            />
          </GridLayout>
        </FieldSection>
      )}

      {/* Additional Information */}
      <FieldSection title={t('modals.deviceDetails.additionalInformation')}>
        <ReadOnlyField
          label={t('modals.deviceDetails.additionalInfo')}
          value={device.additionalInfo || ''}
          multiline
          variant="minimal"
        />
      </FieldSection>

      {/* Metadata */}
      <MetadataSection
        id={device.id}
        searchText={device.searchText || undefined}
        createdTime={device.createdTime}
        updatedTime={device.updatedTime}
      />
      </BaseDetailsModal>

      <EditDeviceModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSave={handleEditSave}
        device={device}
        availableCustomers={availableCustomers}
        availableDeviceProfiles={availableDeviceProfiles}
      />
    </>
  );
};
