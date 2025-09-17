import React from 'react';
import { TextField, Typography, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import type { AuditLog } from '../../types/auditLog';

interface AuditLogDetailsModalProps {
  open: boolean;
  onClose: () => void;
  auditLog: AuditLog | null;
}

export const AuditLogDetailsModal: React.FC<AuditLogDetailsModalProps> = ({
  open,
  onClose,
  auditLog,
}) => {
  const { t } = useTranslation();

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

  const formatDetails = (actionData: any) => {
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
    <BaseModal
      open={open}
      onClose={onClose}
      title={t('pages.auditLogs.auditLogDetails')}
      maxWidth="lg"
      fullWidth
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Basic Information */}
        <Box>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('pages.auditLogs.basicInformation')}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
            <TextField
              label={t('pages.auditLogs.timestamp')}
              value={formatTimestamp(auditLog.createdTime)}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label={t('pages.auditLogs.actionType')}
              value={auditLog.actionType || t('common.notSpecified')}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label={t('pages.auditLogs.actionStatus')}
              value={auditLog.actionStatus || t('common.notSpecified')}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label={t('pages.auditLogs.entityType')}
              value={auditLog.entityType || t('common.notSpecified')}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label={t('pages.auditLogs.entityName')}
              value={auditLog.entityName || t('common.notSpecified')}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label={t('pages.auditLogs.user')}
              value={auditLog.userName || t('common.notSpecified')}
              InputProps={{ readOnly: true }}
              fullWidth
            />
          </Box>
        </Box>

        {/* Action Failure Details */}
        {auditLog.actionFailureDetails && (
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              {t('pages.auditLogs.failureDetails')}
            </Typography>
            <TextField
              value={auditLog.actionFailureDetails}
              InputProps={{ readOnly: true }}
              fullWidth
              multiline
              rows={4}
            />
          </Box>
        )}

        {/* Action Data */}
        <Box>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('pages.auditLogs.actionData')}
          </Typography>
          <TextField
            value={formatDetails(auditLog.actionData)}
            InputProps={{ readOnly: true }}
            fullWidth
            multiline
            rows={15}
            sx={{
              '& .MuiInputBase-input': {
                fontFamily: 'monospace',
                fontSize: '0.875rem',
              },
            }}
          />
        </Box>
      </Box>
    </BaseModal>
  );
};