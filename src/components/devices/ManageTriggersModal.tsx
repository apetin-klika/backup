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
  Tooltip,
} from '@mui/material';
import { Close as CloseIcon, Search as SearchIcon, Link as LinkIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import {
  useGetDevicesForDropdownQuery,
  useGetDeviceRelationsQuery,
  useLazyGetDeviceRelationsQuery,
  useSaveDeviceRelationsMutation,
  useDeleteDeviceRelationsMutation,
} from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import type { Device } from '../../types/device';
import { RELATION_TYPES, MAX_TRIGGER_DEVICES, canHaveTriggers } from '../../types/device';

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
  // Map of target device ID -> sensor ID that already triggers it (excluding current device)
  const [takenDevicesMap, setTakenDevicesMap] = useState<Map<string, string>>(new Map());
  const [loadingRelations, setLoadingRelations] = useState(false);

  // Check if device is unassigned (no customer) - relations not allowed for unassigned devices
  const isUnassignedDevice = !device?.customerId;

  // Fetch devices for dropdown filtered by customer (only same customer devices can be linked)
  // Skip if device is unassigned since relations are not allowed
  const { data: allDevices, isLoading: devicesLoading } = useGetDevicesForDropdownQuery(
    device && device.customerId ? { customerId: device.customerId } : undefined,
    { skip: !open || !device || isUnassignedDevice }
  );

  // Fetch current relations for the source device (sensor)
  const {
    data: currentRelations,
    isLoading: relationsLoading,
    refetch: refetchRelations,
  } = useGetDeviceRelationsQuery(device?.id ?? '', {
    skip: !open || !device,
  });

  // Lazy query to fetch relations for each target device
  const [fetchDeviceRelations] = useLazyGetDeviceRelationsQuery();

  const [saveRelations, { isLoading: saving }] = useSaveDeviceRelationsMutation();
  const [deleteRelations, { isLoading: deleting }] = useDeleteDeviceRelationsMutation();

  // Filter to only show target devices (HWWS/LWC) that can be triggered
  // Customer filtering is done by the API via customerId param
  const availableTargets = useMemo(() => {
    if (!allDevices || !device) return [];
    return allDevices.filter(
      (d) =>
        canHaveTriggers(d.type) &&
        d.id !== device.id
    );
  }, [allDevices, device]);

  // Filter targets by search term
  const filteredTargets = useMemo(() => {
    if (!searchTerm.trim()) return availableTargets;
    const lowerSearch = searchTerm.toLowerCase();
    return availableTargets.filter(
      (d) =>
        d.name.toLowerCase().includes(lowerSearch) ||
        (d.label && d.label.toLowerCase().includes(lowerSearch))
    );
  }, [availableTargets, searchTerm]);

  // Fetch relations for all target devices to check which are already taken
  useEffect(() => {
    const fetchAllTargetRelations = async () => {
      if (!open || !device || availableTargets.length === 0) return;

      setLoadingRelations(true);
      const newTakenMap = new Map<string, string>();

      try {
        // Fetch relations for each target device in parallel
        const results = await Promise.all(
          availableTargets.map(async (target) => {
            const result = await fetchDeviceRelations(target.id).unwrap();
            return { targetId: target.id, relations: result };
          })
        );

        // Build map of taken devices
        for (const { targetId, relations } of results) {
          // Find if this target is triggered by another sensor (not the current device)
          const triggeredBy = relations.find(
            (r) => r.relationType === RELATION_TYPES.TRIGGERED_BY && r.id !== device.id
          );
          if (triggeredBy) {
            newTakenMap.set(targetId, triggeredBy.name);
          }
        }

        setTakenDevicesMap(newTakenMap);
      } catch (error) {
        console.error('Failed to fetch target device relations:', error);
      } finally {
        setLoadingRelations(false);
      }
    };

    fetchAllTargetRelations();
  }, [open, device, availableTargets, fetchDeviceRelations]);

  // Initialize selected devices from current relations
  useEffect(() => {
    if (open && currentRelations) {
      const targetIds = currentRelations
        .filter((r) => r.relationType === RELATION_TYPES.TRIGGERS)
        .map((r) => r.id);
      setSelectedDeviceIds(new Set(targetIds));
    }
  }, [open, currentRelations]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setSearchTerm('');
      setTakenDevicesMap(new Map());
    }
  }, [open]);

  const handleToggleDevice = (deviceId: string) => {
    // Check if device is taken by another sensor
    if (takenDevicesMap.has(deviceId) && !selectedDeviceIds.has(deviceId)) {
      const sensorName = takenDevicesMap.get(deviceId);
      showError(t('pages.devices.triggers.alreadyTaken', { sensorName }));
      return;
    }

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

    try {
      // Use DELETE endpoint when clearing all relations
      if (selectedDeviceIds.size === 0) {
        await deleteRelations(device.id).unwrap();
        showSuccess(t('pages.devices.triggers.clearSuccess'));
      } else {
        const relations = Array.from(selectedDeviceIds).map((id) => ({
          id,
          relationType: RELATION_TYPES.TRIGGERS,
        }));

        await saveRelations({
          deviceId: device.id,
          relations,
        }).unwrap();
        showSuccess(t('pages.devices.triggers.saveSuccess'));
      }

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

  const isSaving = saving || deleting;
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

  if (!device) return null;

  const isLoading = devicesLoading || relationsLoading || loadingRelations;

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
        <Box>
          <Typography variant="h6" component="span">
            {t('pages.devices.triggers.title')}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {device.label ? `${device.label} (${device.name})` : device.name}
          </Typography>
        </Box>
        <IconButton
          onClick={handleCancel}
          disabled={isSaving}
          sx={{
            color: 'grey.500',
            '&:hover': { backgroundColor: 'grey.100' },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2, display: 'flex', flexDirection: 'column' }}>
        {/* Show alert if device is unassigned */}
        {isUnassignedDevice ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t('pages.devices.triggers.unassignedDeviceWarning')}
          </Alert>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('pages.devices.triggers.descriptionInverted', {
                deviceName: device.label || device.name,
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
          placeholder={t('pages.devices.triggers.searchPlaceholderTargets')}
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

        {/* No targets available */}
        {!isLoading && availableTargets.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('pages.devices.triggers.noTargetsAvailable')}
          </Alert>
        )}

        {/* No search results */}
        {!isLoading && availableTargets.length > 0 && filteredTargets.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('pages.devices.triggers.noSearchResults')}
          </Alert>
        )}

        {/* Targets list */}
        {!isLoading && filteredTargets.length > 0 && (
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
            {filteredTargets.map((target) => {
              const isSelected = selectedDeviceIds.has(target.id);
              const isTaken = takenDevicesMap.has(target.id);
              const takenBySensorName = takenDevicesMap.get(target.id);
              const isDisabled =
                (!isSelected && selectedDeviceIds.size >= MAX_TRIGGER_DEVICES) || isTaken;

              const listItem = (
                <ListItem key={target.id} disablePadding>
                  <ListItemButton
                    onClick={() => handleToggleDevice(target.id)}
                    disabled={isDisabled}
                    dense
                    sx={{
                      opacity: isTaken ? 0.6 : 1,
                    }}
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
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {target.label || target.name}
                          {isTaken && (
                            <Chip
                              icon={<LinkIcon sx={{ fontSize: '0.75rem !important' }} />}
                              label={t('pages.devices.triggers.takenBy', { sensorName: takenBySensorName })}
                              size="small"
                              color="warning"
                              variant="outlined"
                              sx={{ height: 20, fontSize: '0.65rem' }}
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box
                          component="span"
                          sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
                        >
                          <Typography component="span" variant="caption" color="text.secondary">
                            {target.name}
                          </Typography>
                          <Chip
                            component="span"
                            label={target.type || 'Unknown'}
                            size="small"
                            color={target.type === 'HWWS' ? 'error' : 'warning'}
                            variant="outlined"
                            sx={{ height: 18, fontSize: '0.7rem' }}
                          />
                        </Box>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              );

              // Wrap in tooltip if taken
              if (isTaken) {
                return (
                  <Tooltip
                    key={target.id}
                    title={t('pages.devices.triggers.takenTooltip', { sensorName: takenBySensorName })}
                    placement="left"
                  >
                    <span>{listItem}</span>
                  </Tooltip>
                );
              }

              return listItem;
            })}
          </List>
        )}
        </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={handleCancel} disabled={isSaving} color="inherit">
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isSaving || !hasChanges || isUnassignedDevice}
          variant="contained"
          color="primary"
          startIcon={isSaving ? <CircularProgress size={16} /> : null}
        >
          {isSaving ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
