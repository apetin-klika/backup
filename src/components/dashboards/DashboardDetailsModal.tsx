import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, Chip, Stack } from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import { BaseDetailsModal, ReadOnlyField, FieldSection, GridLayout, MetadataSection } from '../common';
import { useRoleUtils } from '../../hooks/useRole';
import type { DashboardWithDeviceProfile } from '../../store/api/dashboardsApi';
import { EditDashboardModal } from './EditDashboardModal';
import type { EditDashboardPayload } from './types';

interface DashboardDetailsModalProps {
  open: boolean;
  onClose: () => void;
  dashboard: DashboardWithDeviceProfile | null;
  deviceProfileName?: string;
  availableCustomers?: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string }>;
  onEdit: (updated: EditDashboardPayload) => void;
}

export const DashboardDetailsModal: React.FC<DashboardDetailsModalProps> = ({
  open,
  onClose,
  dashboard,
  availableDeviceProfiles = [],
  availableCustomers = [],
  deviceProfileName,
  onEdit,
}) => {
  const { t } = useTranslation();
  const { isTenantAdmin, isCustomerUser, isCustomerManager } = useRoleUtils();
  const [editOpen, setEditOpen] = useState(false);

  const assignedCustomerTitles = useMemo(
    () => (dashboard?.assignedCustomers || []).map((c) => c.title),
    [dashboard?.assignedCustomers],
  );

  const handleEditSuccess = useCallback(
    (data: EditDashboardPayload) => {
      onEdit(data);
      setEditOpen(false);
    },
    [onEdit],
  );

  if (!dashboard) return null;

  const currentDeviceProfileName = dashboard.config?.filters.deviceProfileId
    ? availableDeviceProfiles.find((profile) => profile.id === dashboard?.config?.filters.deviceProfileId)?.name ||
      deviceProfileName ||
      t('common.unknownProfile')
    : deviceProfileName || t('common.unknownProfile');

  const canEdit = isTenantAdmin(); // Restrict editing to tenant admins (adjust if needed)

  const actions = canEdit ? (
    <IconButton
      onClick={() => setEditOpen(true)}
      size="small"
      sx={{
        color: 'grey.500',
        '&:hover': { backgroundColor: 'grey.100', color: 'primary.main' },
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
        title={t('modals.dashboardDetails.title', 'Dashboard details')}
        actions={actions}
      >
        <FieldSection title={t('modals.dashboardDetails.generalInformation', 'General information')}>
          <GridLayout spacing={2}>
            <ReadOnlyField
              label={t('modals.dashboardDetails.title', 'Title')}
              value={dashboard.title}
              variant="minimal"
            />
            <ReadOnlyField
              label={t('modals.dashboardDetails.deviceProfile', 'Device profile')}
              value={currentDeviceProfileName}
              variant="minimal"
            />
          </GridLayout>

          <ReadOnlyField
            label={t('modals.dashboardDetails.description', 'Description')}
            value={dashboard.description || ''}
            multiline
            variant="minimal"
          />
        </FieldSection>

        {!(isCustomerUser() || isCustomerManager()) && (
          <FieldSection title={t('modals.dashboardDetails.assignedCustomers', 'Assigned customers')}>
            {assignedCustomerTitles.length > 0 ? (
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {assignedCustomerTitles.map((name) => (
                  <Chip key={name} label={name} size="small" />
                ))}
              </Stack>
            ) : (
              <ReadOnlyField label={t('common.customers')} value={t('common.unassigned')} variant="minimal" />
            )}
          </FieldSection>
        )}

        <MetadataSection
          id={dashboard.id}
          createdTime={new Date(dashboard.createdTime).toLocaleString()}
          updatedTime={new Date(dashboard.updatedTime).toLocaleString()}
        />
      </BaseDetailsModal>

      <EditDashboardModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={handleEditSuccess}
        dashboard={dashboard}
        availableCustomers={availableCustomers}
        availableDeviceProfiles={availableDeviceProfiles}
      />
    </>
  );
};
