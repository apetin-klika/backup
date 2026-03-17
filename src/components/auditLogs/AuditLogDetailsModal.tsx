import React from 'react';
import { GridLayout } from '../common/layout/GridLayout';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import type { AuditLog } from '../../types/auditLog';
import { ReadOnlyField } from '../common';
import { useRoleUtils } from '../../hooks/useRole';

interface AuditLogDetailsModalProps {
  open: boolean;
  onClose: () => void;
  auditLog: AuditLog | null;
}

export const AuditLogDetailsModal: React.FC<AuditLogDetailsModalProps> = ({ open, onClose, auditLog }) => {
  const { t } = useTranslation();
  const { isTenantAdmin } = useRoleUtils();

  if (!auditLog) {
    return null;
  }

  const formatTimestamp = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleString();
    } catch (error) {
      return t('common.unknown');
    }
  };

  const formatDetails = (actionData: unknown) => {
    if (!actionData) {
      return t('pages.auditLogs.noActionData');
    }

    try {
      return JSON.stringify(actionData, null, 2);
    } catch (error) {
      return t('pages.auditLogs.invalidActionData');
    }
  };

  return (
    <BaseModal open={open} onClose={onClose} title={t('pages.auditLogs.auditLogDetails')} maxWidth="lg" fullWidth>
      <GridLayout spacing={2}>
        <ReadOnlyField
          label={t('pages.auditLogs.timestamp')}
          value={formatTimestamp(auditLog.createdTime)}
          variant="minimal"
        />
        <ReadOnlyField
          label={t('pages.auditLogs.actionType')}
          value={auditLog.actionType || t('common.notSpecified')}
          variant="minimal"
        />
      </GridLayout>
      <GridLayout spacing={2}>
        <ReadOnlyField
          label={t('pages.auditLogs.actionStatus')}
          value={auditLog.actionStatus || t('common.notSpecified')}
          variant="minimal"
        />
        <ReadOnlyField
          label={t('pages.auditLogs.entityType')}
          value={auditLog.entityType || t('common.notSpecified')}
          variant="minimal"
        />
      </GridLayout>
      <GridLayout spacing={2}>
        <ReadOnlyField
          label={t('pages.auditLogs.entityName')}
          value={auditLog.entityName || t('common.notSpecified')}
          variant="minimal"
        />
        <ReadOnlyField
          label={t('pages.auditLogs.user')}
          value={auditLog.userName || t('common.notSpecified')}
          variant="minimal"
        />
      </GridLayout>

      {isTenantAdmin() && (
        <GridLayout spacing={2}>
          <ReadOnlyField
            label={t('pages.auditLogs.ipAddress')}
            value={auditLog.ipAddress || t('common.notAvailable')}
            variant="minimal"
          />
        </GridLayout>
      )}

      {/* Action Failure Details */}
      {auditLog.actionFailureDetails && (
        <ReadOnlyField
          value={auditLog.actionFailureDetails}
          label={t('pages.auditLogs.failureDetails')}
          variant="minimal"
          multiline
        />
      )}

      {/* Action Data */}
      <ReadOnlyField
        label={t('pages.auditLogs.actionData')}
        value={formatDetails(auditLog.actionData)}
        variant="minimal"
        multiline
        rows={15}
        sx={{
          '&': {
            fontFamily: 'monospace',
            fontSize: '0.8rem',
          },
        }}
      />
    </BaseModal>
  );
};
