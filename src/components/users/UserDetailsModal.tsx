import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '../../types/user';
import { BaseDetailsModal, ReadOnlyField, FieldSection, GridLayout } from '../common';
import { getRoleNameTranslated } from '../../utils/roleFormatUtils';
import { EditUserModal } from './EditUserModal';
import { IconButton } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import { useRoleUtils } from '../../hooks/useRole';

interface UserDetailsModalProps {
  open: boolean;
  onClose: () => void;
  onEdit?: (updatedUser: User) => void;
  user: User | null;
  customerName?: string;
  tenantName?: string;
  availableCustomers: Array<{ id: string; title: string }>;
  availableTenants?: Array<{ id: string; title: string }>;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
  open,
  onClose,
  onEdit,
  user,
  customerName,
  tenantName,
  availableCustomers,
  availableTenants,
}) => {
  const { t } = useTranslation();
  const { canManageUsers, canAccessAllTenants, isTenantAdmin } = useRoleUtils();
  const [editModalOpen, setEditModalOpen] = useState(false);

  if (!user) return null;

  const getLanguageName = (language: string) => {
    switch (language) {
      case 'en':
        return t('pages.users.languages.english');
      case 'es':
        return t('pages.users.languages.spanish');
      default:
        return language;
    }
  };

  const getNotificationChannelsDisplay = () => {
    if (!user.notificationChannels || user.notificationChannels.length === 0) {
      return t('common.notSpecified');
    }
    return user.notificationChannels
      .map((channel) => t(`pages.users.notificationChannels.${channel}`))
      .join(', ');
  };

  const handleEditClick = () => {
    setEditModalOpen(true);
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSave = (updatedUser: User) => {
    onEdit?.(updatedUser);
    setEditModalOpen(false);
  };

  // Determine if customer field should be shown (for CUSTOMER_USER and CUSTOMER_MANAGER roles)
  const shouldShowCustomerField = user.role === 'CUSTOMER_USER' || user.role === 'CUSTOMER_MANAGER';

  // Determine if edit button should be shown
  // TENANT_ADMIN can only edit CUSTOMER_MANAGER and CUSTOMER_USER
  const canEditUser = canManageUsers && (!isTenantAdmin() || user.role === 'CUSTOMER_MANAGER' || user.role === 'CUSTOMER_USER');

  const actions = canEditUser && (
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
  );

  return (
    <>
      <BaseDetailsModal open={open} onClose={onClose} title={t('modals.userDetails.title')} actions={actions}>
        {/* Personal Information */}
        <FieldSection title={t('modals.userDetails.personalInformation')}>
          <GridLayout spacing={2}>
            <ReadOnlyField label={t('modals.userDetails.firstName')} value={user.firstName} variant="minimal" />
            <ReadOnlyField label={t('modals.userDetails.lastName')} value={user.lastName} variant="minimal" />
          </GridLayout>

          <GridLayout spacing={2}>
            <ReadOnlyField label={t('modals.userDetails.email')} value={user.email} variant="minimal" />
            <ReadOnlyField
              label={t('modals.userDetails.phone')}
              value={user.phone || t('common.notSpecified')}
              variant="minimal"
            />
          </GridLayout>

          <GridLayout spacing={2}>
            <ReadOnlyField
              label={t('modals.userDetails.preferredLanguage')}
              value={getLanguageName(user.preferredLanguage)}
              variant="minimal"
            />

            {(user.role === 'CUSTOMER_USER' || user.role === 'CUSTOMER_MANAGER') && (
              <ReadOnlyField
                label={t('pages.users.addUserForm.notificationChannels')}
                value={getNotificationChannelsDisplay()}
                variant="minimal"
              />
            )}
          </GridLayout>
        </FieldSection>
       

        {/* Account Information */}
        <FieldSection title={t('modals.userDetails.accountInformation')}>
          <GridLayout>
            <ReadOnlyField
              label={t('modals.userDetails.role')}
              value={getRoleNameTranslated(user.role, t)}
              type="chip"
            />
            {canAccessAllTenants && user.role !== 'SYS_ADMIN' && (
              <ReadOnlyField
                label={t('modals.userDetails.tenantName')}
                value={tenantName || t('common.unassigned')}
                variant="minimal"
              />
            )}
            {shouldShowCustomerField && (
              <ReadOnlyField
                label={t('modals.userDetails.customerName')}
                value={customerName || t('common.unassigned')}
                variant="minimal"
              />
            )}
          </GridLayout>
        </FieldSection>
      </BaseDetailsModal>

      <EditUserModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSuccess={handleEditSave}
        user={user}
        availableCustomers={availableCustomers}
        availableTenants={availableTenants}
      />
    </>
  );
};
