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
import { RELATION_TYPES, MAX_TRIGGER_DEVICES, canHaveTriggers, canBeTrigger } from '../../types/device';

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
  // Map of target device ID -> array of device names it's already linked to (excluding current device)
  const [linkedDevicesMap, setLinkedDevicesMap] = useState<Map<string, string[]>>(new Map());
  // Map of target device ID -> total relation count excluding current device (for limit enforcement)
  const [targetRelationCountMap, setTargetRelationCountMap] = useState<Map<string, number>>(new Map());
  const [loadingRelations, setLoadingRelations] = useState(false);

  // Determine mode based on device type
  const isSensorMode = canBeTrigger(device?.type); // AWARE device — selects Indicators to TRIGGER

  // The relation type used when saving
  const saveRelationType = isSensorMode ? RELATION_TYPES.TRIGGERS : RELATION_TYPES.TRIGGERED_BY;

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

  // Filter to show appropriate target devices based on mode
  // Sensor mode: show LWC/HWWS (Indicators); Indicator mode: show AWARE (Sensors)
  // Customer filtering is done by the API via customerId param
  const availableTargets = useMemo(() => {
    if (!allDevices || !device) return [];
    if (isSensorMode) {
      return allDevices.filter((d) => canHaveTriggers(d.type) && d.id !== device.id);
    }
    return allDevices.filter((d) => canBeTrigger(d.type) && d.id !== device.id);
  }, [allDevices, device, isSensorMode]);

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

  // Fetch relations for all target devices to show existing links (informational)
  useEffect(() => {
    const fetchAllTargetRelations = async () => {
      if (!open || !device || availableTargets.length === 0) return;

      setLoadingRelations(true);
      const newLinkedMap = new Map<string, string[]>();
      const newCountMap = new Map<string, number>();

      try {
        // Fetch relations for each target device in parallel
        const results = await Promise.all(
          availableTargets.map(async (target) => {
            const result = await fetchDeviceRelations(target.id).unwrap();
            return { targetId: target.id, relations: result };
          })
        );

        // Build map of linked devices (informational) and track relation counts
        for (const { targetId, relations } of results) {
          // Count total relations for this target excluding the current device
          const otherRelationsCount = relations.filter((r) => r.id !== device.id).length;
          newCountMap.set(targetId, otherRelationsCount);

          if (isSensorMode) {
            // For each Indicator target, find other Sensors that already trigger it
            const otherSensors = relations
              .filter((r) => r.relationType === RELATION_TYPES.TRIGGERED_BY && r.id !== device.id)
              .map((r) => r.name);
            if (otherSensors.length > 0) {
              newLinkedMap.set(targetId, otherSensors);
            }
          } else {
            // For each Sensor target, find Indicators it already triggers
            const otherIndicators = relations
              .filter((r) => r.relationType === RELATION_TYPES.TRIGGERS && r.id !== device.id)
              .map((r) => r.name);
            if (otherIndicators.length > 0) {
              newLinkedMap.set(targetId, otherIndicators);
            }
          }
        }

        setLinkedDevicesMap(newLinkedMap);
        setTargetRelationCountMap(newCountMap);
      } catch (error) {
        console.error('Failed to fetch target device relations:', error);
      } finally {
        setLoadingRelations(false);
      }
    };

    fetchAllTargetRelations();
  }, [open, device, availableTargets, fetchDeviceRelations, isSensorMode]);

  // Initialize selected devices from current relations
  useEffect(() => {
    if (open && currentRelations) {
      const targetIds = currentRelations
        .filter((r) => r.relationType === saveRelationType)
        .map((r) => r.id);
      setSelectedDeviceIds(new Set(targetIds));
    }
  }, [open, currentRelations, saveRelationType]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setSearchTerm('');
      setLinkedDevicesMap(new Map());
      setTargetRelationCountMap(new Map());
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

    try {
      // Use DELETE endpoint when clearing all relations
      if (selectedDeviceIds.size === 0) {
        await deleteRelations(device.id).unwrap();
        showSuccess(t('pages.devices.triggers.clearSuccess'));
      } else {
        const relations = Array.from(selectedDeviceIds).map((id) => ({
          id,
          relationType: saveRelationType,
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
        .filter((r) => r.relationType === saveRelationType)
        .map((r) => r.id)
    );
    if (currentIds.size !== selectedDeviceIds.size) return true;
    for (const id of selectedDeviceIds) {
      if (!currentIds.has(id)) return true;
    }
    return false;
  }, [currentRelations, selectedDeviceIds, saveRelationType]);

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
            {isSensorMode
              ? t('pages.devices.triggers.title')
              : t('pages.devices.triggers.titleIndicator')}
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
              {isSensorMode
                ? t('pages.devices.triggers.descriptionInverted', {
                    deviceName: device.label || device.name,
                  })
                : t('pages.devices.triggers.description', {
                    deviceType: device.type === 'HWWS'
                      ? t('pages.devices.triggers.siren')
                      : t('pages.devices.triggers.crossingLight'),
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
          placeholder={isSensorMode
            ? t('pages.devices.triggers.searchPlaceholderTargets')
            : t('pages.devices.triggers.searchPlaceholder')}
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
            {isSensorMode
              ? t('pages.devices.triggers.noTargetsAvailable')
              : t('pages.devices.triggers.noSensorsAvailable')}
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
              const linkedNames = linkedDevicesMap.get(target.id);
              const hasLinks = !!linkedNames && linkedNames.length > 0;
              const isAtRelationLimit = !isSelected && (targetRelationCountMap.get(target.id) ?? 0) >= MAX_TRIGGER_DEVICES;
              const isDisabled = (!isSelected && selectedDeviceIds.size >= MAX_TRIGGER_DEVICES) || isAtRelationLimit;

              return (
                <ListItem key={target.id} disablePadding>
                  <ListItemButton
                    onClick={() => handleToggleDevice(target.id)}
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
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {target.label || target.name}
                          {isAtRelationLimit && (
                            <Tooltip
                              title={t('pages.devices.triggers.deviceAtLimit', { max: MAX_TRIGGER_DEVICES })}
                              placement="top"
                            >
                              <Chip
                                label={t('pages.devices.triggers.limitReached')}
                                size="small"
                                color="error"
                                variant="outlined"
                                sx={{ height: 20, fontSize: '0.65rem' }}
                              />
                            </Tooltip>
                          )}
                          {hasLinks && !isAtRelationLimit && (
                            <Tooltip
                              title={isSensorMode
                                ? t('pages.devices.triggers.alsoTriggeredBy', { deviceNames: linkedNames.join(', ') })
                                : t('pages.devices.triggers.alsoTriggers', { deviceNames: linkedNames.join(', ') })}
                              placement="top"
                            >
                              <Chip
                                icon={<LinkIcon sx={{ fontSize: '0.75rem !important' }} />}
                                label={isSensorMode
                                  ? t('pages.devices.triggers.linkedToSensors', { count: linkedNames.length })
                                  : t('pages.devices.triggers.linkedToIndicators', { count: linkedNames.length })}
                                size="small"
                                color="info"
                                variant="outlined"
                                sx={{ height: 20, fontSize: '0.65rem' }}
                              />
                            </Tooltip>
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
                            color={target.type === 'HWWS' ? 'error' : target.type === 'LWC' ? 'warning' : 'primary'}
                            variant="outlined"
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
