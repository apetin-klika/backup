import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Button,
  Typography,
  Box,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  PersonAdd as PersonAddIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import type { Device } from '../../types/device';
import { BaseModal } from '../common';
import { useFetchAllUsers } from '../../hooks/useFetchAllUsers';
import { formatRole } from '../../utils/roleFormatUtils';

// UserDropdownItem type matches the API response
type UserDropdownItem = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
};

interface AlertSettingsEditModalProps {
  open: boolean;
  onClose: () => void;
  device: Device | null;
  onSave: (deviceId: string, alarmSettings: { enabled: boolean; usersList: string[] }) => Promise<void>;
}

export const AlertSettingsEditModal: React.FC<AlertSettingsEditModalProps> = ({
  open,
  onClose,
  device,
  onSave,
}) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [alarmEnabled, setAlarmEnabled] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSelectedUsersExpanded, setIsSelectedUsersExpanded] = useState(true);

  // Fetch all users for the device's customer (handles pagination automatically)
  const { data: allUsers, isLoading: usersLoading } = useFetchAllUsers(
    {
      customerId: device?.customerId || undefined,
    },
    open && Boolean(device?.customerId) // Only fetch when modal is open and device has a customer
  );

  const hasCustomer = Boolean(device?.customerId);

  // Initialize state when device changes
  useEffect(() => {
    if (device && open) {
      setAlarmEnabled(device.alarmSettings?.enabled || false);
      setSelectedUserIds(device.alarmSettings?.usersList || []);
      setSearchTerm('');
      setSaveError(null);
    }
  }, [device, open]);

  // Filter users based on search term
  const filteredUsers = useMemo(() => {
    if (!searchTerm) return allUsers;
    const term = searchTerm.toLowerCase();
    return allUsers.filter(
      (user) =>
        user.firstName.toLowerCase().includes(term) ||
        user.lastName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
    );
  }, [allUsers, searchTerm]);

  // Get available users (not already selected)
  const availableUsers = useMemo(() => {
    return filteredUsers.filter((user) => !selectedUserIds.includes(user.id));
  }, [filteredUsers, selectedUserIds]);

  // Get selected users with full info
  // Create a map for efficient lookup
  const usersMap = useMemo(() => {
    const map = new Map<string, UserDropdownItem>();
    allUsers.forEach((user) => map.set(user.id, user));
    return map;
  }, [allUsers]);

  // Get selected users - includes all IDs even if user data isn't loaded yet
  const selectedUsers = useMemo(() => {
    return selectedUserIds.map((userId) => {
      const user = usersMap.get(userId);
      // If user data is available, return it; otherwise return a placeholder
      return user || {
        id: userId,
        email: userId, // Fallback to showing ID as email
        firstName: '',
        lastName: '',
        role: '',
      };
    });
  }, [selectedUserIds, usersMap]);

  // Handlers
  const handleAddUser = useCallback((userId: string) => {
    setSelectedUserIds((prev) => [...prev, userId]);
  }, []);

  const handleRemoveUser = useCallback((userId: string) => {
    setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
  }, []);

  const handleAddAllUsers = useCallback(() => {
    const allUserIds = allUsers.map((user) => user.id);
    setSelectedUserIds(allUserIds);
  }, [allUsers]);

  const handleRemoveAllUsers = useCallback(() => {
    setSelectedUserIds([]);
  }, []);

  const handleSave = useCallback(async () => {
    if (!device) return;

    setIsSaving(true);
    setSaveError(null);

    try {
      await onSave(device.id, {
        enabled: alarmEnabled,
        usersList: selectedUserIds,
      });
      onClose();
    } catch (error: any) {
      setSaveError(error?.message || t('modals.alertSettingsEdit.saveError'));
    } finally {
      setIsSaving(false);
    }
  }, [device, alarmEnabled, selectedUserIds, onSave, onClose, t]);

  const getUserDisplayName = useCallback((user: UserDropdownItem) => {
    // Check if this is a placeholder user (email equals ID, which means it's a UUID fallback)
    // Real users have email addresses, not UUIDs
    if (user.email === user.id && !user.firstName && !user.lastName) {
      return t('common.unknownUser');
    }
    // Check if user has an invalid role for alert recipients
    // Only CUSTOMER_MANAGER and CUSTOMER_USER should be shown
    if (user.role && user.role !== 'CUSTOMER_MANAGER' && user.role !== 'CUSTOMER_USER') {
      return t('common.unknownUser');
    }
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    const roleFormatted = formatRole(user.role, t);
    return `${fullName || user.email} (${roleFormatted})`;
  }, [t]);

  if (!device) {
    return null;
  }

  return (
    <BaseModal
      open={open}
      onClose={onClose}
      title={t('modals.alertSettingsEdit.title')}
      maxWidth="md"
      isLoading={isSaving}
      onCancel={onClose}
      onConfirm={handleSave}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
    >
      <Box sx={{ pt: 2 }}>
        {/* Device Info */}
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          {t('modals.alertSettingsEdit.deviceInformation')}
        </Typography>
          <Typography variant="body2" gutterBottom>
            {device.label || device.name}
          </Typography>

          <Divider sx={{ my: 2 }} />

          {/* Alarm Enabled Toggle */}
          <FormControlLabel
            control={
              <Switch
                checked={alarmEnabled}
                onChange={(e) => setAlarmEnabled(e.target.checked)}
                color="primary"
              />
            }
            label={t('modals.alertSettingsEdit.enableAlarms')}
          />

          <Divider sx={{ my: 2 }} />

          {/* Alert Recipients Section */}
          <Typography variant="subtitle2" gutterBottom>
            {t('modals.alertSettingsEdit.alertRecipients')}
          </Typography>

          {/* No Customer Warning */}
          {!hasCustomer && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {t('modals.alertSettingsEdit.noCustomerWarning')}
            </Alert>
          )}

          {/* Selected Users */}
          <Box sx={{ mb: 2 }}>
            <Box 
              sx={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                mb: 1,
                cursor: selectedUserIds.length > 0 ? 'pointer' : 'default',
              }}
              onClick={() => selectedUserIds.length > 0 && setIsSelectedUsersExpanded(!isSelectedUsersExpanded)}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {t('modals.alertSettingsEdit.selectedUsers')} ({selectedUserIds.length})
                </Typography>
                {selectedUserIds.length > 0 && (
                  <IconButton size="small" sx={{ p: 0 }}>
                    {isSelectedUsersExpanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                  </IconButton>
                )}
              </Box>
              {selectedUserIds.length > 0 && isSelectedUsersExpanded && (
                <Button 
                  size="small" 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveAllUsers();
                  }} 
                  color="error" 
                  disabled={!hasCustomer}
                >
                  {t('modals.alertSettingsEdit.removeAll')}
                </Button>
              )}
            </Box>
            {selectedUserIds.length === 0 ? (
              <Alert severity="info">{t('modals.alertSettingsEdit.noUsersSelected')}</Alert>
            ) : isSelectedUsersExpanded ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {selectedUsers.map((user) => {
                  const isUnknownUser = user.email === user.id && !user.firstName && !user.lastName;
                  // Check if user has an invalid role for alert recipients
                  const hasInvalidRole = user.role && user.role !== 'CUSTOMER_MANAGER' && user.role !== 'CUSTOMER_USER';
                  const shouldShowAsUnknown = isUnknownUser || hasInvalidRole;
                  
                  return (
                    <Chip
                      key={user.id}
                      label={getUserDisplayName(user)}
                      onDelete={hasCustomer ? () => handleRemoveUser(user.id) : undefined}
                      deleteIcon={<DeleteIcon />}
                      variant="filled"
                      color={shouldShowAsUnknown ? 'default' : 'primary'}
                      disabled={!hasCustomer}
                      sx={shouldShowAsUnknown ? { opacity: 0.6 } : undefined}
                    />
                  );
                })}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', ml: 1 }}>
                {t('modals.alertSettingsEdit.usersCollapsed', { count: selectedUserIds.length })}
              </Typography>
            )}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Available Users to Add */}
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {t('modals.alertSettingsEdit.availableUsers')}
              </Typography>
              <Button
                size="small"
                startIcon={<PersonAddIcon />}
                onClick={handleAddAllUsers}
                disabled={!hasCustomer || allUsers.length === selectedUserIds.length || usersLoading}
              >
                {t('modals.alertSettingsEdit.addAll')}
              </Button>
            </Box>

            {/* Search Field */}
            <TextField
              fullWidth
              size="small"
              placeholder={t('modals.alertSettingsEdit.searchUsers')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ mb: 2 }}
              disabled={!hasCustomer}
            />

            {/* Available Users List */}
            {!hasCustomer ? (
              <Alert severity="info">
                {t('modals.alertSettingsEdit.assignCustomerFirst')}
              </Alert>
            ) : usersLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                <CircularProgress size={24} />
              </Box>
            ) : availableUsers.length === 0 ? (
              <Alert severity="info">
                {searchTerm
                  ? t('modals.alertSettingsEdit.noUsersMatchSearch')
                  : t('modals.alertSettingsEdit.allUsersSelected')}
              </Alert>
            ) : (
              <List
                sx={{
                  maxHeight: 300,
                  overflow: 'auto',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1,
                }}
              >
                {availableUsers.map((user) => (
                  <ListItem key={user.id} dense>
                    <ListItemText
                      primary={getUserDisplayName(user)}
                      secondary={user.email}
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        size="small"
                        onClick={() => handleAddUser(user.id)}
                        color="primary"
                      >
                        <AddIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            )}
          </Box>

          {/* Error Alert */}
          {saveError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {saveError}
            </Alert>
          )}
        </Box>
    </BaseModal>
  );
};
