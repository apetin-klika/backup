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
  Alert,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useAssignDeviceToCustomerMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import type { Device } from '../../types/device';

interface CustomerOption {
  id: string;
  title: string;
}

interface BulkAssignCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  devices: Device[];
  availableCustomers: CustomerOption[];
}

export const BulkAssignCustomerModal: React.FC<BulkAssignCustomerModalProps> = ({
  open,
  onClose,
  onSuccess,
  devices,
  availableCustomers,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [assignDeviceToCustomer] = useAssignDeviceToCustomerMutation();

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDeviceList, setShowDeviceList] = useState(false);

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setSelectedCustomerId('');
      setShowDeviceList(false);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!selectedCustomerId || devices.length === 0) return;

    setIsLoading(true);

    try {
      // Assign all devices to the selected customer
      const results = await Promise.allSettled(
        devices.map((device) =>
          assignDeviceToCustomer({
            customerId: selectedCustomerId,
            deviceId: device.id,
          }).unwrap()
        )
      );

      // Count successes and failures
      const successCount = results.filter((r) => r.status === 'fulfilled').length;
      const failureCount = results.filter((r) => r.status === 'rejected').length;

      if (successCount > 0) {
        const assignedCustomer = availableCustomers.find((c) => c.id === selectedCustomerId);
        const customerName = assignedCustomer?.title || t('common.unknownCustomer');

        showSuccess(
          t('modals.bulkAssignCustomer.success', {
            count: successCount,
            customerName,
          })
        );
      }

      if (failureCount > 0) {
        showError(
          t('modals.bulkAssignCustomer.partialError', {
            count: failureCount,
          })
        );
      }

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (error: any) {
      console.error('Failed to assign devices to customer:', error);
      showError(t('modals.bulkAssignCustomer.error'));
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  const getCustomerDisplayName = (customer: CustomerOption): string => {
    return customer.title || `Customer ${customer.id}`;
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
        {t('modals.bulkAssignCustomer.title')}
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
          {t('modals.bulkAssignCustomer.description', { count: devices.length })}
        </Typography>

        {/* Show list of devices */}
        <Box sx={{ mb: 3 }}>
          <Button
            variant="text"
            size="small"
            onClick={() => setShowDeviceList(!showDeviceList)}
            sx={{ mb: 1, textTransform: 'none' }}
          >
            {showDeviceList
              ? t('modals.bulkAssignCustomer.hideDeviceList')
              : t('modals.bulkAssignCustomer.showDeviceList')}
          </Button>

          {showDeviceList && (
            <List
              dense
              sx={{
                maxHeight: 200,
                overflow: 'auto',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'background.paper',
              }}
            >
              {devices.map((device) => {
                const primaryText = device.label || device.name;
                const secondaryFirstLine = device.label ? device.name : undefined;
                const customerTitle = (device as any).customer?.title;
                const secondaryText = secondaryFirstLine
                  ? customerTitle
                    ? `${secondaryFirstLine} • ${customerTitle}`
                    : secondaryFirstLine
                  : customerTitle || undefined;

                return (
                  <ListItem key={device.id}>
                    <ListItemText
                      primary={primaryText}
                      secondary={secondaryText}
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                );
              })}
            </List>
          )}
        </Box>

        <FormControl fullWidth variant="outlined" sx={{ mb: 2 }}>
          <InputLabel id="customer-select-label">{t('modals.bulkAssignCustomer.selectCustomer')}</InputLabel>
          <Select
            labelId="customer-select-label"
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            label={t('modals.bulkAssignCustomer.selectCustomer')}
            disabled={isLoading}
          >
            {availableCustomers.length === 0 ? (
              <MenuItem disabled>{t('modals.bulkAssignCustomer.noCustomersAvailable')}</MenuItem>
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
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t('modals.bulkAssignCustomer.noCustomersWarning')}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={handleCancel} disabled={isLoading} color="inherit">
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isLoading || !selectedCustomerId || availableCustomers.length === 0 || devices.length === 0}
          variant="contained"
          color="primary"
          startIcon={isLoading ? <CircularProgress size={16} /> : null}
        >
          {isLoading ? t('common.loading') : t('modals.bulkAssignCustomer.assign')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
