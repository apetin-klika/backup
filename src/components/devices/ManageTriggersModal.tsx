import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  CircularProgress,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Checkbox,
  Alert,
  Chip,
} from '@mui/material';
import { Close as CloseIcon, Search as SearchIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import {
  useGetDevicesQuery,
  useGetDeviceRelationsQuery,
  useSaveDeviceRelationsMutation,
} from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import type { Device } from '../../types/device';
import { DEVICE_TYPES, RELATION_TYPES, MAX_TRIGGER_DEVICES, canBeTrigger } from '../../types/device';

interface ManageTriggersModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  device: Device | null;
}

export const ManageTriggersModal: React.FC<ManageTriggersModalProps> = ({
  open,
  onClose,
  onSuccess,
  device,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<Set<string>>(new Set());

  // Fetch sensor devices (AWARE and ALERT2 types) for the same customer
  const { data: sensorsData, isLoading: sensorsLoading } = useGetDevicesQuery(
    {
      page: 1,
      limit: 100, // Get more devices for selection
      customerIds: device?.customerId ? [device.customerId] : undefined,
    },
    { skip: !open || !device }
  );

  // Fetch current relations for the device
  const {
    data: currentRelations,
    isLoading: relationsLoading,
    refetch: refetchRelations,
  } = useGetDeviceRelationsQuery(device?.id ?? '', {
    skip: !open || !device,
  });

  const [saveRelations, { isLoading: saving }] = useSaveDeviceRelationsMutation();

  // Filter to only show sensor devices that can be triggers
  const availableSensors = useMemo(() => {
    if (!sensorsData?.devices) return [];
    return sensorsData.devices.filter(
      (d) => canBeTrigger(d.type) && d.id !== device?.id
    );
  }, [sensorsData?.devices, device?.id]);

  // Filter sensors by search term
  const filteredSensors = useMemo(() => {
    if (!searchTerm.trim()) return availableSensors;
    const lowerSearch = searchTerm.toLowerCase();
    return availableSensors.filter(
      (d) =>
        d.name.toLowerCase().includes(lowerSearch) ||
        (d.label && d.label.toLowerCase().includes(lowerSearch))
    );
  }, [availableSensors, searchTerm]);

  // Initialize selected devices from current relations
  useEffect(() => {
    if (open && currentRelations) {
      const triggerIds = currentRelations
        .filter((r) => r.relationType === RELATION_TYPES.TRIGGERS)
        .map((r) => r.id);
      setSelectedDeviceIds(new Set(triggerIds));
    }
  }, [open, currentRelations]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setSearchTerm('');
    }
  }, [open]);

  const handleToggleDevice = (deviceId: string) => {
    setSelectedDeviceIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(deviceId)) {
        newSet.delete(deviceId);
      } else {
        // Check max limit before adding
        if (newSet.size >= MAX_TRIGGER_DEVICES) {
          showError(t('pages.devices.triggers.maxTriggersReached', { max: MAX_TRIGGER_DEVICES }));
          return prev;
        }
        newSet.add(deviceId);
      }
      return newSet;
    });
  };

  const handleClearAll = () => {
    setSelectedDeviceIds(new Set());
  };

  const handleSubmit = async () => {
    if (!device) return;

    // Backend requires at least 1 relation - can't save empty array
    if (selectedDeviceIds.size === 0) {
      showError(t('pages.devices.triggers.minTriggerRequired'));
      return;
    }

    try {
      const relations = Array.from(selectedDeviceIds).map((id) => ({
        id,
        relationType: RELATION_TYPES.TRIGGERS,
      }));

      await saveRelations({
        deviceId: device.id,
        relations,
      }).unwrap();

      showSuccess(t('pages.devices.triggers.saveSuccess'));
      refetchRelations();
      onSuccess?.();
      onClose();
    } catch (error: unknown) {
      console.error('Failed to save device triggers:', error);
      showError(t('pages.devices.triggers.saveError'));
    }
  };

  const handleCancel = () => {
    onClose();
  };

  const isLoading = sensorsLoading || relationsLoading;

  // Check if current relations exist (already saved)
  const hasExistingRelations = useMemo(() => {
    if (!currentRelations) return false;
    return currentRelations.filter((r) => r.relationType === RELATION_TYPES.TRIGGERS).length > 0;
  }, [currentRelations]);

  const hasChanges = useMemo(() => {
    if (!currentRelations) return selectedDeviceIds.size > 0;
    const currentIds = new Set(
      currentRelations
        .filter((r) => r.relationType === RELATION_TYPES.TRIGGERS)
        .map((r) => r.id)
    );
    if (currentIds.size !== selectedDeviceIds.size) return true;
    for (const id of selectedDeviceIds) {
      if (!currentIds.has(id)) return true;
    }
    return false;
  }, [currentRelations, selectedDeviceIds]);

  // Can't save if no selections and there are existing relations (backend requires min 1)
  const cannotClearAll = hasExistingRelations && selectedDeviceIds.size === 0;

  if (!device) return null;

  const deviceTypeLabel =
    device.type === DEVICE_TYPES.HWWS
      ? t('pages.devices.triggers.siren')
      : t('pages.devices.triggers.crossingLight');

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth="sm"
      fullWidth
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxHeight: '80vh',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
          fontSize: '1.25rem',
          fontWeight: 500,
        }}
      >
        {t('pages.devices.triggers.title')}
        <IconButton
          onClick={handleCancel}
          disabled={saving}
          sx={{
            color: 'grey.500',
            '&:hover': { backgroundColor: 'grey.100' },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2, display: 'flex', flexDirection: 'column' }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {t('pages.devices.triggers.description', {
            deviceName: device.label || device.name,
            deviceType: deviceTypeLabel,
          })}
        </Typography>

        {/* Selection count and limit */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Chip
            label={t('pages.devices.triggers.selectedCount', {
              count: selectedDeviceIds.size,
              max: MAX_TRIGGER_DEVICES,
            })}
            color={selectedDeviceIds.size >= MAX_TRIGGER_DEVICES ? 'warning' : 'default'}
            size="small"
          />
          {selectedDeviceIds.size > 0 && (
            <Button
              size="small"
              onClick={handleClearAll}
              sx={{ minWidth: 'auto', textTransform: 'none', py: 0 }}
            >
              {t('pages.devices.triggers.clearAll')}
            </Button>
          )}
          {selectedDeviceIds.size >= MAX_TRIGGER_DEVICES && (
            <Typography variant="caption" color="warning.main">
              {t('pages.devices.triggers.maxReached')}
            </Typography>
          )}
        </Box>

        {/* Search field */}
        <TextField
          fullWidth
          size="small"
          placeholder={t('pages.devices.triggers.searchPlaceholder')}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ mb: 2 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
        />

        {/* Loading state */}
        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {/* Warning when trying to clear all triggers */}
        {cannotClearAll && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t('pages.devices.triggers.cannotClearAll')}
          </Alert>
        )}

        {/* No sensors available */}
        {!isLoading && availableSensors.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('pages.devices.triggers.noSensorsAvailable')}
          </Alert>
        )}

        {/* No search results */}
        {!isLoading && availableSensors.length > 0 && filteredSensors.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('pages.devices.triggers.noSearchResults')}
          </Alert>
        )}

        {/* Sensors list */}
        {!isLoading && filteredSensors.length > 0 && (
          <List
            sx={{
              flex: 1,
              overflow: 'auto',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              maxHeight: 300,
            }}
          >
            {filteredSensors.map((sensor) => {
              const isSelected = selectedDeviceIds.has(sensor.id);
              const isDisabled =
                !isSelected && selectedDeviceIds.size >= MAX_TRIGGER_DEVICES;

              return (
                <ListItem key={sensor.id} disablePadding>
                  <ListItemButton
                    onClick={() => handleToggleDevice(sensor.id)}
                    disabled={isDisabled}
                    dense
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Checkbox
                        edge="start"
                        checked={isSelected}
                        tabIndex={-1}
                        disableRipple
                        disabled={isDisabled}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={sensor.label || sensor.name}
                      secondary={
                        <Box
                          component="span"
                          sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
                        >
                          <Typography component="span" variant="caption" color="text.secondary">
                            {sensor.name}
                          </Typography>
                          <Chip
                            component="span"
                            label={sensor.type || 'Unknown'}
                            size="small"
                            sx={{ height: 18, fontSize: '0.7rem' }}
                          />
                        </Box>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={handleCancel} disabled={saving} color="inherit">
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={saving || !hasChanges || cannotClearAll}
          variant="contained"
          color="primary"
          startIcon={saving ? <CircularProgress size={16} /> : null}
        >
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
