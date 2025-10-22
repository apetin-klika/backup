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
  Alert,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import { Close as CloseIcon, Warning as WarningIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useUnassignDeviceFromCustomerMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import type { Device } from '../../types/device';

interface BulkUnassignCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  devices: Device[];
}

export const BulkUnassignCustomerModal: React.FC<BulkUnassignCustomerModalProps> = ({
  open,
  onClose,
  onSuccess,
  devices,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [unassignDeviceFromCustomer] = useUnassignDeviceFromCustomerMutation();

  const [isLoading, setIsLoading] = useState(false);
  const [showDeviceList, setShowDeviceList] = useState(false);

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setShowDeviceList(false);
    }
  }, [open]);

  const handleConfirm = async () => {
    if (devices.length === 0) return;

    setIsLoading(true);

    try {
      // Unassign all devices from their customers
      const results = await Promise.allSettled(
        devices.map((device) => unassignDeviceFromCustomer(device.id).unwrap())
      );

      // Count successes and failures
      const successCount = results.filter((r) => r.status === 'fulfilled').length;
      const failureCount = results.filter((r) => r.status === 'rejected').length;

      if (successCount > 0) {
        showSuccess(
          t('modals.bulkUnassignCustomer.success', {
            count: successCount,
          })
        );
      }

      if (failureCount > 0) {
        showError(
          t('modals.bulkUnassignCustomer.partialError', {
            count: failureCount,
          })
        );
      }

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (error: any) {
      console.error('Failed to unassign devices from customer:', error);
      showError(t('modals.bulkUnassignCustomer.error'));
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    onClose();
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
        {t('modals.bulkUnassignCustomer.title')}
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
        <Alert severity="warning" icon={<WarningIcon />} sx={{ mb: 3 }}>
          {t('modals.bulkUnassignCustomer.warning', { count: devices.length })}
        </Alert>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {t('modals.bulkUnassignCustomer.description', { count: devices.length })}
        </Typography>

        {/* Show list of devices */}
        <Box>
          <Button
            variant="text"
            size="small"
            onClick={() => setShowDeviceList(!showDeviceList)}
            sx={{ mb: 1, textTransform: 'none' }}
          >
            {showDeviceList
              ? t('modals.bulkUnassignCustomer.hideDeviceList')
              : t('modals.bulkUnassignCustomer.showDeviceList')}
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
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={handleCancel} disabled={isLoading} color="inherit">
          {t('common.cancel')}
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={isLoading || devices.length === 0}
          variant="contained"
          color="warning"
          startIcon={isLoading ? <CircularProgress size={16} /> : null}
        >
          {isLoading ? t('common.loading') : t('modals.bulkUnassignCustomer.confirm')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
