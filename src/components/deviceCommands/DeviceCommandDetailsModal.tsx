import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DeviceCommand, DeviceCommandData } from '../../types/deviceCommand';
import {
  isLegacyCommand,
  isSirenWrappedCommand,
  isSirenFlatCommand,
  isLightFlatCommand,
  getCommandDisplayString,
  getCommandIssuer,
} from '../../types/deviceCommand';
import {
  useGetDeviceByIdQuery,
  useGetCustomerShortInfoQuery,
  useGetTenantByIdQuery,
} from '../../store/api';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
} from '../common';
import { useRoleUtils } from '../../hooks/useRole';

interface DeviceCommandDetailsModalProps {
  open: boolean;
  onClose: () => void;
  deviceCommand: DeviceCommand | null;
}

export const DeviceCommandDetailsModal: React.FC<DeviceCommandDetailsModalProps> = ({
  open,
  onClose,
  deviceCommand,
}) => {
  const { t } = useTranslation();
  const { isCustomerManager, isCustomerUser } = useRoleUtils();

  // Determine if we should hide customer and tenant fields
  const shouldHideCustomerAndTenant = isCustomerManager() || isCustomerUser();

  // Fetch related data for display names
  const { data: device, isLoading: deviceLoading } = useGetDeviceByIdQuery(deviceCommand?.deviceId || '', {
    skip: !deviceCommand?.deviceId,
  });
  
  const { data: customer, isLoading: customerLoading } = useGetCustomerShortInfoQuery(deviceCommand?.customerId || '', {
    skip: !deviceCommand?.customerId || shouldHideCustomerAndTenant,
  });
  
  const { data: tenant, isLoading: tenantLoading } = useGetTenantByIdQuery(deviceCommand?.tenantId || '', {
    skip: !deviceCommand?.tenantId || shouldHideCustomerAndTenant,
  });

  if (!deviceCommand) return null;

  // Helper functions for display values
  const getDeviceDisplayName = () => {
    if (deviceLoading) return t('common.loading');
    if (device?.label) return device.label;
    if (device?.name) return device.name;
    return deviceCommand.deviceId;
  };

  const getCustomerDisplayName = () => {
    if (customerLoading) return t('common.loading');
    if (customer?.title) return customer.title;
    return deviceCommand.customerId;
  };

  const getTenantDisplayName = () => {
    if (tenantLoading) return t('common.loading');
    if (tenant?.title) return tenant.title;
    return deviceCommand.tenantId;
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleString();
    } catch (error) {
      return t('common.unknown');
    }
  };

  const formatCommandSendDate = (command: DeviceCommandData) => {
    try {
      let cmdSendDate: number | undefined;
      if (isLegacyCommand(command)) {
        cmdSendDate = command.params.cmdSendDate;
      } else if (isSirenWrappedCommand(command)) {
        cmdSendDate = command.params.cmdSendDate;
      }
      if (cmdSendDate) {
        return new Date(cmdSendDate).toLocaleString();
      }
      return t('common.notSpecified');
    } catch (error) {
      return t('common.unknown');
    }
  };

  const formatCommandData = (command: DeviceCommand['command']) => {
    try {
      return JSON.stringify(command, null, 2);
    } catch (error) {
      return t('common.invalidData');
    }
  };

  return (
    <BaseDetailsModal
      open={open}
      onClose={onClose}
      title={t('modals.deviceCommandDetails.title')}
      maxWidth="lg"
    >
      {/* Basic Information */}
      <FieldSection title={t('modals.deviceCommandDetails.basicInformation')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr' }}>
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.timestamp')}
            value={formatTimestamp(deviceCommand.createdTime)}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.type')}
            value={deviceCommand.type}
            type="chip"
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.issuer')}
            value={getCommandIssuer(deviceCommand) || t('common.notSpecified')}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.commandSendDate')}
            value={formatCommandSendDate(deviceCommand.command)}
            variant="minimal"
          />
        </GridLayout>
        
        <ReadOnlyField
          label={t('modals.deviceCommandDetails.commands')}
          value={getCommandDisplayString(deviceCommand.command)}
          variant="minimal"
          sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
        />
      </FieldSection>

      {/* Command Details */}
      <FieldSection title={t('modals.deviceCommandDetails.commandDetails')}>
        <GridLayout spacing={2} columns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr' }}>
          {'method' in deviceCommand.command && (
            <ReadOnlyField
              label={t('modals.deviceCommandDetails.method')}
              value={deviceCommand.command.method}
              variant="minimal"
            />
          )}
          {'timeout' in deviceCommand.command && (
            <ReadOnlyField
              label={t('modals.deviceCommandDetails.timeout')}
              value={`${deviceCommand.command.timeout}ms`}
              variant="minimal"
            />
          )}
          {isLegacyCommand(deviceCommand.command) && (
            <>
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.deviceType')}
                value={deviceCommand.command.params.deviceType?.[0] || t('common.notSpecified')}
                variant="minimal"
              />
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.node')}
                value={deviceCommand.command.params.node?.[0] || t('common.notSpecified')}
                variant="minimal"
              />
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.destinationImei')}
                value={deviceCommand.command.params.destinationImei?.[0] || t('common.notSpecified')}
                variant="minimal"
              />
            </>
          )}
          {isSirenWrappedCommand(deviceCommand.command) && (
            <>
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.deviceType')}
                value={deviceCommand.command.params.deviceType || t('common.notSpecified')}
                variant="minimal"
              />
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.node')}
                value={deviceCommand.command.params.node?.[0] || t('common.notSpecified')}
                variant="minimal"
              />
            </>
          )}
          {isSirenFlatCommand(deviceCommand.command) && (
            <ReadOnlyField
              label={t('modals.deviceCommandDetails.deviceType')}
              value={deviceCommand.command.deviceType || t('common.notSpecified')}
              variant="minimal"
            />
          )}
          {isLightFlatCommand(deviceCommand.command) && (
            <>
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.deviceType')}
                value={deviceCommand.command.deviceType || t('common.notSpecified')}
                variant="minimal"
              />
              <ReadOnlyField
                label={t('modals.deviceCommandDetails.commandType')}
                value={deviceCommand.command.command.type}
                variant="minimal"
              />
              {Object.keys(deviceCommand.command.command.params).length > 0 && (
                <ReadOnlyField
                  label={t('modals.deviceCommandDetails.relayParams')}
                  value={Object.entries(deviceCommand.command.command.params)
                    .map(([key, value]) => `${key}: ${value ? 'ON' : 'OFF'}`)
                    .join(', ')}
                  variant="minimal"
                  sx={{ fontFamily: 'monospace' }}
                />
              )}
            </>
          )}
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.device')}
            value={getDeviceDisplayName()}
            variant="minimal"
          />
          {!shouldHideCustomerAndTenant && (
            <ReadOnlyField
              label={t('modals.deviceCommandDetails.customer')}
              value={getCustomerDisplayName()}
              variant="minimal"
            />
          )}
          {!shouldHideCustomerAndTenant && (
            <ReadOnlyField
              label={t('modals.deviceCommandDetails.tenant')}
              value={getTenantDisplayName()}
              variant="minimal"
            />
          )}
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.commandId')}
            value={deviceCommand.id}
            variant="minimal"
            sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}
          />
          <ReadOnlyField
            label={t('modals.deviceCommandDetails.deviceId')}
            value={deviceCommand.deviceId}
            variant="minimal"
            sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}
          />
        </GridLayout>
      </FieldSection>

      {/* Raw Command Data */}
      <FieldSection title={t('modals.deviceCommandDetails.rawCommandData')}>
        <ReadOnlyField
          label={t('modals.deviceCommandDetails.fullCommandData')}
          value={formatCommandData(deviceCommand.command)}
          variant="minimal"
          multiline
          rows={12}
          sx={{
            fontFamily: 'monospace',
            fontSize: '0.8rem',
          }}
        />
      </FieldSection>
    </BaseDetailsModal>
  );
};