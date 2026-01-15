import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, Box, Chip, Typography, CircularProgress } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import type { Device } from '../../types/device';
import { requiresNetworkConfig, isLWCDeviceData, isHWWSDeviceData, canHaveTriggers, canBeTrigger, RELATION_TYPES } from '../../types/device';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';
import { EditDeviceModal } from './EditDeviceModal';
import { EditDeviceLabelModal } from './EditDeviceLabelModal';
import { useRole, useRoleUtils } from '../../hooks/useRole';
import { useGetDeviceRelationsQuery } from '../../store/api';
import { useGetDeviceSnapshot } from '../../store/api/telemetryApi';

interface DeviceDetailsModalProps {
  open: boolean;
  onClose: () => void;
  device: Device | null;
  deviceProfileName?: string;
  customerName?: string;
  onEdit?: (device: { id: string; name: string; label?: string | null; type?: string | null; deviceProfileId?: string; customerId?: string | null; additionalInfo?: string | null }) => void;
  onEditLabel?: (deviceId: string, label: string | null) => Promise<void>;
  availableCustomers?: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string; isDefault: boolean }>;
}

export const DeviceDetailsModal: React.FC<DeviceDetailsModalProps> = ({
  open,
  onClose,
  device,
  deviceProfileName,
  customerName,
  onEdit,
  onEditLabel,
  availableCustomers = [],
  availableDeviceProfiles = [],
}) => {
  const { t } = useTranslation();
  const { canManageCustomers } = useRole();
  const { isCustomerUser, isCustomerManager, isTenantAdmin } = useRoleUtils();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editLabelModalOpen, setEditLabelModalOpen] = useState(false);

  // Check if user is CUSTOMER_USER or CUSTOMER_MANAGER
  const isCustomerRole = isCustomerUser() || isCustomerManager();

  // Fetch device snapshot (telemetry) for GPS coordinates
  const { data: deviceSnapshot } = useGetDeviceSnapshot(device?.id, ['lat', 'lon']);

  // Fetch device relations
  const shouldFetchRelations = open && device && (canHaveTriggers(device.type) || canBeTrigger(device.type));
  const { data: deviceRelations, isLoading: relationsLoading } = useGetDeviceRelationsQuery(
    device?.id ?? '',
    { skip: !shouldFetchRelations }
  );

  // Filter relations by type
  const triggerRelations = useMemo(() => {
    if (!deviceRelations) return [];
    return deviceRelations.filter((r) => r.relationType === RELATION_TYPES.TRIGGERS);
  }, [deviceRelations]);

  const triggeredByRelations = useMemo(() => {
    if (!deviceRelations) return [];
    return deviceRelations.filter((r) => r.relationType === RELATION_TYPES.TRIGGERED_BY);
  }, [deviceRelations]);

  // Check if device type requires network config and get the config from device.data
  const networkConfig = useMemo(() => {
    if (!device) return null;
    
    const deviceType = device.type ?? null;
    if (!requiresNetworkConfig(deviceType)) return null;
    
    // Get config from device.data field
    const data = device.data;
    if (!data) return null;
    
    if (isLWCDeviceData(data, deviceType) || isHWWSDeviceData(data, deviceType)) {
      return {
        ipAddress: data.primaryHost,
        primaryPort: data.primaryPort,
        fallbackIpAddress: data.failoverHost,
        failoverPort: data.failoverPort,
        // GPS comes from telemetry (deviceSnapshot), not device.data
        gpsLatitude: deviceSnapshot?.lat?.toString() || '',
        gpsLongitude: deviceSnapshot?.lon?.toString() || '',
      };
    }
    
    return null;
  }, [device, deviceSnapshot]);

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
    if (isTenantAdmin()) {
      setEditModalOpen(true);
    } else if (isCustomerManager()) {
      setEditLabelModalOpen(true);
    }
  };

  const handleEditClose = () => {
    setEditModalOpen(false);
  };

  const handleEditLabelClose = () => {
    setEditLabelModalOpen(false);
  };

  const handleEditSave = (updatedDevice: { id: string; name: string; label?: string | null; type?: string | null; deviceProfileId?: string; customerId?: string | null; additionalInfo?: string | null }) => {
    onEdit?.(updatedDevice);
    setEditModalOpen(false);
  };

  const handleEditLabelSave = async (deviceId: string, label: string | null) => {
    if (onEditLabel) {
      await onEditLabel(deviceId, label);
    }
    setEditLabelModalOpen(false);
  };

  // Temporarily hide edit button
  // const actions = null;
  
  // Show edit button for TENANT_ADMIN (full edit) or CUSTOMER_MANAGER (label edit only)
  const actions = (
    (isTenantAdmin() && onEdit && canManageCustomers && availableDeviceProfiles.length > 0) ||
    (isCustomerManager() && onEditLabel)
  ) ? (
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

        <GridLayout spacing={2}>
          {/* Device Type as Chip */}
          <ReadOnlyField
            label={t('modals.deviceDetails.type')}
            value={device.type || 'Unknown Type'}
            type="chip"
          />

          {/* Device Visibility as Chip */}
          <ReadOnlyField
            label={t('common.visibility')}
            value={device.public ? t('common.public') : t('common.private')}
            type="chip"
          />
        </GridLayout>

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

      {/* Network Configuration - only show for LWC/HWWS profiles */}
      {networkConfig && !isCustomerRole && (
        <FieldSection title={t('pages.devices.addDeviceForm.networkConfiguration')}>
          <GridLayout spacing={2}>
            <ReadOnlyField
              label={t('pages.devices.addDeviceForm.ipAddress')}
              value={networkConfig.ipAddress && networkConfig.primaryPort 
                ? `${networkConfig.ipAddress}:${networkConfig.primaryPort}` 
                : t('common.notSpecified')}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('pages.devices.addDeviceForm.fallbackIpAddress')}
              value={networkConfig.fallbackIpAddress && networkConfig.failoverPort 
                ? `${networkConfig.fallbackIpAddress}:${networkConfig.failoverPort}` 
                : t('common.notSpecified')}
              variant="minimal"
            />
          </GridLayout>
          <GridLayout spacing={2}>
            <ReadOnlyField
              label={t('pages.devices.addDeviceForm.gpsLatitude')}
              value={networkConfig.gpsLatitude || t('common.notSpecified')}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('pages.devices.addDeviceForm.gpsLongitude')}
              value={networkConfig.gpsLongitude || t('common.notSpecified')}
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

      {/* Device Relations - Triggers (for Siren/Crossing Lights) */}
      {canHaveTriggers(device.type) && (
        <FieldSection title={t('pages.devices.triggers.triggersSection')}>
          {relationsLoading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={16} />
              <Typography variant="body2" color="text.secondary">
                {t('common.loading')}
              </Typography>
            </Box>
          ) : triggerRelations.length > 0 ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {triggerRelations.map((relation) => (
                <Chip
                  key={relation.id}
                  label={relation.name}
                  size="small"
                  variant="outlined"
                  color="primary"
                />
              ))}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {t('pages.devices.triggers.noTriggers')}
            </Typography>
          )}
        </FieldSection>
      )}

      {/* Device Relations - Triggered By (for Sensors) */}
      {canBeTrigger(device.type) && (
        <FieldSection title={t('pages.devices.triggers.triggeredBySection')}>
          {relationsLoading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={16} />
              <Typography variant="body2" color="text.secondary">
                {t('common.loading')}
              </Typography>
            </Box>
          ) : triggeredByRelations.length > 0 ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {triggeredByRelations.map((relation) => (
                <Chip
                  key={relation.id}
                  label={relation.name}
                  size="small"
                  variant="outlined"
                  color={relation.name.includes('LWC') || relation.name.includes('Light') ? 'warning' : 'error'}
                />
              ))}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {t('pages.devices.triggers.noTriggeredBy')}
            </Typography>
          )}
        </FieldSection>
      )}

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
        snapshot={deviceSnapshot}
        availableCustomers={availableCustomers}
        availableDeviceProfiles={availableDeviceProfiles}
      />

      <EditDeviceLabelModal
        open={editLabelModalOpen}
        onClose={handleEditLabelClose}
        onSave={handleEditLabelSave}
        device={device}
      />
    </>
  );
};
