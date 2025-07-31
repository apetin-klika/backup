import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAssignDeviceToCustomerMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import type { Device } from '../../types/device';

interface CustomerOption {
  id: string;
  title: string | null;
  name: string | null;
}

interface AssignCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  device: Device | null;
  availableCustomers: CustomerOption[];
}

export const AssignCustomerModal: React.FC<AssignCustomerModalProps> = ({
  open,
  onClose,
  onSuccess,
  device,
  availableCustomers,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [assignDeviceToCustomer, { isLoading }] = useAssignDeviceToCustomerMutation();
  
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setSelectedCustomerId('');
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!device || !selectedCustomerId) return;

    try {
      await assignDeviceToCustomer({
        customerId: selectedCustomerId,
        deviceId: device.id,
      }).unwrap();

      const assignedCustomer = availableCustomers.find(c => c.id === selectedCustomerId);
      const customerName = assignedCustomer?.title || assignedCustomer?.name || 'Unknown Customer';
      
      showSuccess(t('modals.assignCustomer.success', { 
        deviceName: device.name,
        customerName
      }));
      
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (error: any) {
      console.error('Failed to assign device to customer:', error);
      
      // Handle different error scenarios
      let errorMessage = t('modals.assignCustomer.error');
      if (error?.status === 403) {
        errorMessage = t('modals.assignCustomer.accessDenied');
      } else if (error?.status === 404) {
        errorMessage = t('modals.assignCustomer.notFound');
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      }
      
      showError(errorMessage);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  if (!device) return null;

  const getCustomerDisplayName = (customer: CustomerOption): string => {
    return customer.title || customer.name || `Customer ${customer.id}`;
  };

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
        {t('modals.assignCustomer.title')}
        <IconButton
          onClick={handleCancel}
          disabled={isLoading}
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
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {t('modals.assignCustomer.description', { deviceName: device.name })}
        </Typography>

        <FormControl fullWidth variant="outlined" sx={{ mb: 3 }}>
          <InputLabel id="customer-select-label">
            {t('modals.assignCustomer.selectCustomer')}
          </InputLabel>
          <Select
            labelId="customer-select-label"
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            label={t('modals.assignCustomer.selectCustomer')}
            disabled={isLoading}
          >
            {availableCustomers.length === 0 ? (
              <MenuItem disabled>
                {t('modals.assignCustomer.noCustomersAvailable')}
              </MenuItem>
            ) : (
              availableCustomers.map((customer) => (
                <MenuItem key={customer.id} value={customer.id}>
                  {getCustomerDisplayName(customer)}
                </MenuItem>
              ))
            )}
          </Select>
        </FormControl>

        {availableCustomers.length === 0 && (
          <Box
            sx={{
              p: 2,
              backgroundColor: 'warning.light',
              borderRadius: 1,
              mb: 2,
            }}
          >
            <Typography variant="body2" color="warning.contrastText">
              {t('modals.assignCustomer.noCustomersWarning')}
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button
          onClick={handleCancel}
          disabled={isLoading}
          color="inherit"
        >
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isLoading || !selectedCustomerId || availableCustomers.length === 0}
          variant="contained"
          color="primary"
          startIcon={isLoading ? <CircularProgress size={16} /> : null}
        >
          {isLoading ? t('common.loading') : t('modals.assignCustomer.assign')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};