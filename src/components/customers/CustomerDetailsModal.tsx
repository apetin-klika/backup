import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  TextField,
  Box,
  Chip,
} from '@mui/material';
import { Close as CloseIcon, Public as PublicIcon, Lock as PrivateIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import type { Customer } from '../../types/customer';

interface CustomerDetailsModalProps {
  open: boolean;
  onClose: () => void;
  customer: Customer | null;
}

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  open,
  onClose,
  customer,
}) => {
  const { t } = useTranslation();

  if (!customer) return null;

  // TODO: Move to utils
  const formatTimestamp = (timestamp: string) => {
    try {
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toLocaleString();
      }
      return '—';
    } catch (error) {
      console.warn('Failed to format timestamp:', timestamp, error);
      return '—';
    }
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
        {t('modals.customerDetails.title')}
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
            {t('modals.customerDetails.basicInformation')}
          </Typography>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              label={t('modals.customerDetails.title_field')}
              value={customer.title || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.customerDetails.name')}
              value={customer.name || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.customerDetails.email')}
              value={customer.email || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.customerDetails.phone')}
              value={customer.phone || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
          </Box>
          
          {/* Visibility Status */}
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1 }}>
              {t('modals.customerDetails.visibility')}
            </Typography>
            <Chip
              icon={customer.public ? <PublicIcon fontSize="small" /> : <PrivateIcon fontSize="small" />}
              label={customer.public ? t('modals.customerDetails.publicCustomer') : t('modals.customerDetails.privateCustomer')}
              variant="outlined"
              sx={{
                color: customer.public ? 'success.main' : 'warning.main',
                borderColor: customer.public ? 'success.main' : 'warning.main',
              }}
            />
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.customerDetails.addressInformation')}
          </Typography>
        
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label={t('modals.customerDetails.address')}
              value={customer.address || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.customerDetails.address2')}
              value={customer.address2 || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.customerDetails.city')}
                value={customer.city || ''}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.customerDetails.state')}
                value={customer.state || ''}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.customerDetails.zipCode')}
                value={customer.zip || ''}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.customerDetails.country')}
                value={customer.country || ''}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.customerDetails.additionalInformation')}
          </Typography>
        
          <TextField
            label={t('modals.customerDetails.additionalInfo')}
            value={customer.additionalInfo || ''}
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            InputProps={{ readOnly: true }}
          />
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.customerDetails.metadata')}
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.customerDetails.id')}
                value={customer.id}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.customerDetails.tenantId')}
                value={customer.tenantId}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
            <TextField
              label={t('modals.customerDetails.searchText')}
              value={customer.searchText || ''}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.customerDetails.createdTime')}
                value={formatTimestamp(customer.createdTime)}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.customerDetails.updatedTime')}
                value={formatTimestamp(customer.updatedTime)}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
