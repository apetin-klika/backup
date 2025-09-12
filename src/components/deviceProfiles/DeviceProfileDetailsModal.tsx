import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import type { DeviceProfile } from '../../types/deviceProfile';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';
import { EditDeviceProfileModal } from './EditDeviceProfileModal';
import { useRole } from '../../hooks/useRole';

interface DeviceProfileDetailsModalProps {
  open: boolean;
  onClose: () => void;
  deviceProfile: DeviceProfile | null;
  onEdit?: (deviceProfile: { id: string } & Omit<DeviceProfile, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => void;
}

export const DeviceProfileDetailsModal: React.FC<DeviceProfileDetailsModalProps> = ({
  open,
  onClose,
  deviceProfile,
  onEdit,
}) => {
  const { t } = useTranslation();
  const { canManageTenant } = useRole();
  const [editModalOpen, setEditModalOpen] = useState(false);

  if (!deviceProfile) return null;

  const handleEditClick = () => {
    setEditModalOpen(true);
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSave = (updatedDeviceProfile: { id: string } & Omit<DeviceProfile, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => {
    onEdit?.(updatedDeviceProfile);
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
        title={t('modals.deviceProfileDetails.title')}
        actions={actions}
      >
        {/* Profile Information */}
        <FieldSection title={t('modals.deviceProfileDetails.profileInformation')}>
          <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr', md: '1fr', lg: '1fr' }}>
            <ReadOnlyField
              label={t('modals.deviceProfileDetails.name')}
              value={deviceProfile.name || ''}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.deviceProfileDetails.isDefault')}
              value={deviceProfile.isDefault ? t('common.yes') : t('common.no')}
              type="chip"
              chipProps={{
                color: deviceProfile.isDefault ? 'primary' : 'default',
              }}
            />
            <ReadOnlyField
              label={t('modals.deviceProfileDetails.description')}
              value={deviceProfile.description || t('modals.deviceProfileDetails.noDescription')}
              variant="minimal"
              multiline
            />
          </GridLayout>
        </FieldSection>

        {/* Profile Data */}
        {deviceProfile.profileData && (
          <FieldSection title={t('modals.deviceProfileDetails.profileData')}>
            <ReadOnlyField
              label={t('modals.deviceProfileDetails.profileData')}
              value={JSON.stringify(deviceProfile.profileData, null, 2)}
              variant="minimal"
              multiline
            />
          </FieldSection>
        )}

        {/* Metadata */}
        <MetadataSection
          id={deviceProfile.id}
          tenantId={deviceProfile.tenantId}
          searchText={deviceProfile.searchText || undefined}
          createdTime={deviceProfile.createdTime}
          updatedTime={deviceProfile.updatedTime}
        />
      </BaseDetailsModal>

      <EditDeviceProfileModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSave={handleEditSave}
        deviceProfile={deviceProfile}
      />
    </>
  );
};