import React, { useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Divider,
  Alert,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import type { Device } from '../../types/device';

interface BulkCustomerAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  selectedDevices: Device[];
  onAssignCustomer: () => void;
  onUnassignCustomer: () => void;
}

interface DevicesSummary {
  assigned: Device[];
  unassigned: Device[];
}

export const BulkCustomerAssignmentModal: React.FC<BulkCustomerAssignmentModalProps> = ({
  open,
  onClose,
  selectedDevices,
  onAssignCustomer,
  onUnassignCustomer,
}) => {
  const { t } = useTranslation();

  // Separate devices into assigned and unassigned
  const devicesSummary: DevicesSummary = useMemo(() => {
    const assigned: Device[] = [];
    const unassigned: Device[] = [];

    selectedDevices.forEach((device) => {
      if (device.customerId) {
        assigned.push(device);
      } else {
        unassigned.push(device);
      }
    });

    return { assigned, unassigned };
  }, [selectedDevices]);

  const handleAssignClick = () => {
    onAssignCustomer();
  };

  const handleUnassignClick = () => {
    onUnassignCustomer();
  };

  const hasAssignedDevices = devicesSummary.assigned.length > 0;
  const hasUnassignedDevices = devicesSummary.unassigned.length > 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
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
        {t('modals.bulkCustomerAssignment.title')}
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
        {selectedDevices.length === 0 ? (
          <Alert severity="info">{t('modals.bulkCustomerAssignment.noDevicesSelected')}</Alert>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('modals.bulkCustomerAssignment.description', { count: selectedDevices.length })}
            </Typography>

            {/* Devices with customer assignment */}
            {hasAssignedDevices && (
              <Box sx={{ mb: 3 }}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Typography variant="subtitle2" fontWeight="medium">
                    {t('modals.bulkCustomerAssignment.assignedDevices', {
                      count: devicesSummary.assigned.length,
                    })}
                  </Typography>
                  <Button
                    variant="outlined"
                    color="warning"
                    size="small"
                    onClick={handleUnassignClick}
                    sx={{ minWidth: 120 }}
                  >
                    {t('modals.bulkCustomerAssignment.unassignCustomer')}
                  </Button>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {t('modals.bulkCustomerAssignment.assignedDescription')}
                </Typography>
              </Box>
            )}

            {hasAssignedDevices && hasUnassignedDevices && <Divider sx={{ my: 2 }} />}

            {/* Devices without customer assignment */}
            {hasUnassignedDevices && (
              <Box>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Typography variant="subtitle2" fontWeight="medium">
                    {t('modals.bulkCustomerAssignment.unassignedDevices', {
                      count: devicesSummary.unassigned.length,
                    })}
                  </Typography>
                  <Button
                    variant="outlined"
                    color="primary"
                    size="small"
                    onClick={handleAssignClick}
                    sx={{ minWidth: 120 }}
                  >
                    {t('modals.bulkCustomerAssignment.assignCustomer')}
                  </Button>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {t('modals.bulkCustomerAssignment.unassignedDescription')}
                </Typography>
              </Box>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} color="inherit">
          {t('common.close')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
