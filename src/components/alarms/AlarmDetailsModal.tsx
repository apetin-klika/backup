import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Alarm } from '../../types/alarm';
import {
  useGetDeviceByIdQuery,
  useGetCustomerShortInfoQuery,
  useGetTenantByIdQuery,
} from '../../store/api';
import { useRole } from '../../hooks/useRole';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
} from '../common';

interface AlarmDetailsModalProps {
  open: boolean;
  onClose: () => void;
  alarm: Alarm | null;
}

export const AlarmDetailsModal: React.FC<AlarmDetailsModalProps> = ({
  open,
  onClose,
  alarm,
}) => {
  const { t } = useTranslation();
  const { canViewTenantData, canManageCustomers } = useRole();

  // Fetch related data for display names
  const { data: device, isLoading: deviceLoading } = useGetDeviceByIdQuery(alarm?.originatorId || '', {
    skip: !alarm?.originatorId,
  });
  
  // Only fetch customer data for roles that have access (SYS_ADMIN, TENANT_ADMIN)
  const { data: customer, isLoading: customerLoading } = useGetCustomerShortInfoQuery(alarm?.customerId || '', {
    skip: !alarm?.customerId || !canManageCustomers,
  });
  
  // Only fetch tenant data for roles that have access (SYS_ADMIN, TENANT_ADMIN)
  const { data: tenant, isLoading: tenantLoading } = useGetTenantByIdQuery(alarm?.tenantId || '', {
    skip: !alarm?.tenantId || !canViewTenantData,
  });

  if (!alarm) return null;

  // Helper functions for display values
  const getDeviceDisplayName = () => {
    if (deviceLoading) return t('common.loading');
    if (device?.label) return device.label;
    if (device?.name) return device.name;
    return alarm.originatorId;
  };

  const getCustomerDisplayName = () => {
    if (customerLoading) return t('common.loading');
    if (customer?.title) return customer.title;
    return alarm.customerId;
  };

  const getTenantDisplayName = () => {
    if (!canViewTenantData) return t('common.notApplicable');
    if (tenantLoading) return t('common.loading');
    if (tenant?.title) return tenant.title;
    return alarm.tenantId;
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleString();
    } catch (error) {
      return t('common.unknown');
    }
  };

  const getStatusDisplay = () => {
    if (alarm.cleared) {
      return alarm.acknowledged 
        ? { label: t('pages.deviceAlarms.clearedAck'), color: 'success' }
        : { label: t('pages.deviceAlarms.clearedStatus'), color: 'success' };
    } else {
      return alarm.acknowledged 
        ? { label: t('pages.deviceAlarms.activeAck'), color: 'info' }
        : { label: t('pages.deviceAlarms.active'), color: 'error' };
    }
  };

  const formatAdditionalInfo = () => {
    if (!alarm.additionalInfo) return t('common.none');
    try {
      return JSON.stringify(alarm.additionalInfo, null, 2);
    } catch (error) {
      return String(alarm.additionalInfo);
    }
  };

  const statusDisplay = getStatusDisplay();

  return (
    <BaseDetailsModal
      open={open}
      onClose={onClose}
      title={t('modals.alarmDetails.title')}
      maxWidth="lg"
    >
      {/* Basic Information */}
      <FieldSection title={t('modals.alarmDetails.basicInformation')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr' }}>
          <ReadOnlyField
            label={t('modals.alarmDetails.type')}
            value={alarm.type}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.createdTime')}
            value={formatTimestamp(alarm.createdTime)}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.severity')}
            value={alarm.severity}
            type="chip"
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.status')}
            value={statusDisplay.label}
            type="chip"
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Timeline */}
      <FieldSection title={t('modals.alarmDetails.timeline')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr' }}>
          <ReadOnlyField
            label={t('modals.alarmDetails.startTime')}
            value={formatTimestamp(alarm.startTs)}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.endTime')}
            value={alarm.endTs ? formatTimestamp(alarm.endTs) : t('pages.deviceAlarms.stillActive')}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.acknowledgeTime')}
            value={alarm.ackTs ? formatTimestamp(alarm.ackTs) : t('common.notApplicable')}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.assignTime')}
            value={alarm.assignTs ? formatTimestamp(alarm.assignTs) : t('common.notApplicable')}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Entity Information */}
      <FieldSection title={t('modals.alarmDetails.entityInformation')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr' }}>
          <ReadOnlyField
            label={t('modals.alarmDetails.originator')}
            value={getDeviceDisplayName()}
            variant="minimal"
          />
          {canManageCustomers && (
            <ReadOnlyField
              label={t('modals.alarmDetails.customer')}
              value={getCustomerDisplayName()}
              variant="minimal"
            />
          )}
          {canViewTenantData && (
            <ReadOnlyField
              label={t('modals.alarmDetails.tenant')}
              value={getTenantDisplayName()}
              variant="minimal"
            />
          )}
          <ReadOnlyField
            label={t('modals.alarmDetails.assignee')}
            value={alarm.assigneeId || t('common.notAssigned')}
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Status Information */}
      <FieldSection title={t('modals.alarmDetails.statusInformation')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr' }}>
          <ReadOnlyField
            label={t('modals.alarmDetails.acknowledged')}
            value={alarm.acknowledged ? t('common.yes') : t('common.no')}
            type="chip"
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.alarmDetails.cleared')}
            value={alarm.cleared ? t('common.yes') : t('common.no')}
            type="chip"
            variant="minimal"
          />
        </GridLayout>
      </FieldSection>

      {/* Additional Information */}
      <FieldSection title={t('modals.alarmDetails.additionalInformation')}>
        <ReadOnlyField
          label={t('modals.alarmDetails.additionalInfo')}
          value={formatAdditionalInfo()}
          variant="minimal"
          multiline
          rows={6}
          sx={{
            fontFamily: 'monospace',
            fontSize: '0.8rem',
          }}
        />
      </FieldSection>
    </BaseDetailsModal>
  );
};