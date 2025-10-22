import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAssignDeviceToCustomerMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import { SearchableSelect } from '../common';
import type { Device } from '../../types/device';
import type { SearchableOption } from '../common';


interface AssignCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  device: Device | null;
  availableCustomers: SearchableOption[];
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

  const [selectedCustomer, setSelectedCustomer] = useState<SearchableOption | null>(null);

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setSelectedCustomer(null);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!device || !selectedCustomer) return;

    try {
      await assignDeviceToCustomer({
        customerId: selectedCustomer.id,
        deviceId: device.id,
      }).unwrap();

      const customerName = selectedCustomer.label || t('common.unknownCustomer');

      showSuccess(
        t('modals.assignCustomer.success', {
          deviceName: device.name,
          customerName,
        }),
      );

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

        <SearchableSelect
          options={availableCustomers}
          value={selectedCustomer}
          onChange={setSelectedCustomer}
          label={t('modals.assignCustomer.selectCustomer')}
          placeholder={t('modals.assignCustomer.searchPlaceholder')}
          noOptionsText={t('modals.assignCustomer.noCustomersAvailable')}
          disabled={isLoading || availableCustomers.length === 0}
          autoFocus
          getOptionLabel={(option) => ((customer: SearchableOption): string => {
            return customer.label || t('common.unknownCustomer');
          })(option)}
          sx={{ mb: 3 }}
        />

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
        <Button onClick={handleCancel} disabled={isLoading} color="inherit">
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isLoading || !selectedCustomer || availableCustomers.length === 0}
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
