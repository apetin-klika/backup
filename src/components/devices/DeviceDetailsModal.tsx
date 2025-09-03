import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Device } from '../../types/device';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
  MetadataSection,
} from '../common';

interface DeviceDetailsModalProps {
  open: boolean;
  onClose: () => void;
  device: Device | null;
  deviceProfileName?: string;
  customerName?: string;
}

export const DeviceDetailsModal: React.FC<DeviceDetailsModalProps> = ({
  open,
  onClose,
  device,
  deviceProfileName,
  customerName,
}) => {
  const { t } = useTranslation();

  if (!device) return null;

  return (
    <BaseDetailsModal
      open={open}
      onClose={onClose}
      title={t('modals.deviceDetails.title')}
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

        <ReadOnlyField
          label={t('modals.deviceDetails.deviceProfile')}
          value={deviceProfileName || t('common.unknownProfile')}
          variant="minimal"
        />
      </FieldSection>

      {/* Assignment Information */}
      <FieldSection title={t('modals.deviceDetails.assignmentInformation')}>
        <GridLayout>
          <ReadOnlyField
            label={t('modals.deviceDetails.customer')}
            value={customerName || t('common.unassigned')}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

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
  );
};
