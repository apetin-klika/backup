import React from 'react';
import { Dialog, DialogTitle, DialogContent, IconButton, Typography, Box, Chip } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import type { Device } from '../../types/device';

interface ReadOnlyFieldProps {
  label: string;
  value: string;
  multiline?: boolean;
}

const ReadOnlyField: React.FC<ReadOnlyFieldProps> = ({ label, value, multiline = false }) => {
  const { t } = useTranslation();
  const displayValue = value || t('common.notSpecified');
  const isEmpty = !value;

  return (
    <Box sx={{ mb: 1 }}>
      <Typography
        variant="caption"
        component="label"
        sx={{
          display: 'block',
          color: 'text.secondary',
          fontWeight: 500,
          mb: 0.5,
          fontSize: '0.75rem',
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: isEmpty ? 'text.disabled' : 'grey.600',
          fontStyle: isEmpty ? 'italic' : 'normal',
          minHeight: multiline ? '4rem' : 'auto',
          p: 1.5,
          border: '1px solid',
          borderColor: 'grey.300',
          borderRadius: 1,
          backgroundColor: 'grey.100',
          whiteSpace: multiline ? 'pre-wrap' : 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          cursor: 'default',
          userSelect: 'text',
        }}
      >
        {displayValue}
      </Typography>
    </Box>
  );
};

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

  const formatTimestamp = (timestamp: { seconds: number; nanoseconds: number }) => {
    return new Date(timestamp.seconds * 1000).toLocaleString();
  };

  return (
    <Dialog
      open={open}
      onClose={() => {}} // Disable closing on backdrop click
      maxWidth="md"
      fullWidth
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: '60vh',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
          fontSize: '1.5rem',
          fontWeight: 500,
        }}
      >
        {t('modals.deviceDetails.title')}
        <IconButton
          onClick={onClose}
          sx={{
            color: 'grey.500',
            '&:hover': {
              backgroundColor: 'grey.100',
            },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.deviceDetails.deviceInformation')}
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <ReadOnlyField label={t('modals.deviceDetails.name')} value={device.name} />
            <ReadOnlyField label={t('modals.deviceDetails.label')} value={device.label || ''} />
          </Box>

          {/* Device Type */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1 }}>
              {t('modals.deviceDetails.type')}
            </Typography>
            <Chip 
              label={device.type || 'Unknown Type'} 
              variant="outlined" 
              sx={{ 
                textTransform: 'capitalize',
                backgroundColor: 'grey.100',
                color: 'grey.600',
                borderColor: 'grey.300',
                '&:hover': {
                  backgroundColor: 'grey.100',
                  cursor: 'default'
                }
              }} 
            />
          </Box>

          <ReadOnlyField
            label={t('modals.deviceDetails.deviceProfile')}
            value={deviceProfileName || device.deviceProfileId}
          />
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.deviceDetails.assignmentInformation')}
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <ReadOnlyField
              label={t('modals.deviceDetails.customer')}
              value={customerName || device.customerId || 'Unassigned'}
            />
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.deviceDetails.additionalInformation')}
          </Typography>

          <ReadOnlyField
            label={t('modals.deviceDetails.additionalInfo')}
            value={device.additionalInfo || ''}
            multiline
          />
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.deviceDetails.metadata')}
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <ReadOnlyField label={t('modals.deviceDetails.deviceId')} value={device.id} />
            <ReadOnlyField label={t('modals.deviceDetails.searchText')} value={device.searchText || ''} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <ReadOnlyField
                label={t('modals.deviceDetails.createdTime')}
                value={formatTimestamp(device.createdTime)}
              />
              <ReadOnlyField
                label={t('modals.deviceDetails.updatedTime')}
                value={formatTimestamp(device.updatedTime)}
              />
            </Box>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
