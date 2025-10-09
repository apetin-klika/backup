import React, { useState, useMemo } from 'react';
import {
  Typography,
  Box,
  Chip,
  IconButton,
} from '@mui/material';
import {
  Edit as EditIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import type { Device } from '../../types/device';
import { formatRole } from '../../utils/roleFormatUtils';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
} from '../common';
import { AlertSettingsEditModal } from './AlertSettingsEditModal';
import { useFetchAllUsers } from '../../hooks/useFetchAllUsers';

// UserDropdownItem type matches the API response from useGetUsersForDropdownQuery
type UserDropdownItem = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
};

interface AlertSettingsDetailsModalProps {
  open: boolean;
  onClose: () => void;
  device: Device | null;
  onSave?: (deviceId: string, alarmSettings: { enabled: boolean; usersList: string[] }) => Promise<void>;
}

export const AlertSettingsDetailsModal: React.FC<AlertSettingsDetailsModalProps> = ({
  open,
  onClose,
  device,
  onSave,
}) => {
  const { t } = useTranslation();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isRecipientsExpanded, setIsRecipientsExpanded] = useState(false);

  // Fetch all users for the device's customer (same logic as Edit modal)
  const { data: allUsers } = useFetchAllUsers(
    {
      customerId: device?.customerId || undefined,
    },
    open && Boolean(device?.customerId) // Only fetch when modal is open and device has a customer
  );

  // Create a map of userId -> full user object (same logic as Edit modal)
  const userIdToUserMap = useMemo(() => {
    const map = new Map<string, UserDropdownItem>();
    allUsers.forEach((user) => {
      map.set(user.id, user);
    });
    return map;
  }, [allUsers]);

  if (!device) {
    return null;
  }

  const alarmSettings = device.alarmSettings;

  const handleEditClick = () => {
    setEditModalOpen(true);
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditSave = async (deviceId: string, alarmSettings: { enabled: boolean; usersList: string[] }) => {
    if (onSave) {
      await onSave(deviceId, alarmSettings);
    }
    setEditModalOpen(false);
  };

  const actions = (onSave) ? (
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
        title={t('modals.alertSettingsDetails.title')}
        maxWidth="sm"
        actions={actions}
      >
      {/* Device Information */}
      <FieldSection title={t('modals.alertSettingsDetails.deviceInformation')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr' }}>
          <ReadOnlyField
            label={t('modals.alertSettingsDetails.deviceName')}
            value={device.name}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alertSettingsDetails.deviceLabel')}
            value={device.label || '—'}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Alert Settings */}
      <FieldSection title={t('modals.alertSettingsDetails.alertSettings')}>
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1 }}>
            {t('modals.alertSettingsDetails.alarmEnabled')}
          </Typography>
          <Chip
            label={alarmSettings?.enabled ? t('common.yes') : t('common.no')}
            color={alarmSettings?.enabled ? 'success' : 'default'}
            size="small"
          />
        </Box>

        <Box sx={{ mt: 2 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 1,
              cursor: alarmSettings?.usersList && alarmSettings.usersList.length > 0 ? 'pointer' : 'default',
            }}
            onClick={() => {
              if (alarmSettings?.usersList && alarmSettings.usersList.length > 0) {
                setIsRecipientsExpanded(!isRecipientsExpanded);
              }
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {t('modals.alertSettingsDetails.alertRecipients')}
              {alarmSettings?.usersList && alarmSettings.usersList.length > 0 && ` (${alarmSettings.usersList.length})`}:
            </Typography>
            {alarmSettings?.usersList && alarmSettings.usersList.length > 0 && (
              <IconButton size="small" sx={{ p: 0 }}>
                {isRecipientsExpanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
              </IconButton>
            )}
          </Box>
          {!alarmSettings?.usersList || alarmSettings.usersList.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('modals.alertSettingsDetails.noRecipients')}
            </Typography>
          ) : isRecipientsExpanded ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
              {alarmSettings.usersList.map((userId) => {
                const user = userIdToUserMap.get(userId);
                
                // Check if user is unknown (not in map OR is a placeholder with email === id)
                const isUnknownUser = !user || (user.email === user.id && !user.firstName && !user.lastName);
                
                // Check if user has an invalid role for alert recipients
                // Only CUSTOMER_MANAGER and CUSTOMER_USER should be shown
                const hasInvalidRole = user?.role && user.role !== 'CUSTOMER_MANAGER' && user.role !== 'CUSTOMER_USER';
                
                if (isUnknownUser || hasInvalidRole) {
                  return (
                    <Chip
                      key={userId}
                      label={t('common.unknownUser')}
                      size="small"
                      variant="outlined"
                      color="default"
                      sx={{ opacity: 0.6 }}
                    />
                  );
                }
                
                const fullName = `${user.firstName} ${user.lastName}`.trim();
                const roleFormatted = formatRole(user.role, t);
                const label = `${fullName || user.email} (${roleFormatted})`;
                return (
                  <Chip
                    key={userId}
                    label={label}
                    size="small"
                    variant="outlined"
                  />
                );
              })}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', ml: 1 }}>
              {t('modals.alertSettingsDetails.recipientsCollapsed', { count: alarmSettings.usersList.length })}
            </Typography>
          )}
        </Box>
      </FieldSection>
    </BaseDetailsModal>

    <AlertSettingsEditModal
      open={editModalOpen}
      onClose={handleEditClose}
      device={device}
      onSave={handleEditSave}
    />
    </>
  );
};
