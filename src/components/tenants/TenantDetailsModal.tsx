import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  TextField,
  Box
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import type { Tenant } from '../../types/tenant';

interface TenantDetailsModalProps {
  open: boolean;
  onClose: () => void;
  tenant: Tenant | null;
}

export const TenantDetailsModal: React.FC<TenantDetailsModalProps> = ({
  open,
  onClose,
  tenant,
}) => {
  const { t } = useTranslation();

  if (!tenant) return null;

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
        {t('modals.tenantDetails.title')}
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
            {t('modals.tenantDetails.basicInformation')}
          </Typography>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              label={t('modals.tenantDetails.title_field')}
              value={tenant.title}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.tenantDetails.name')}
              value={tenant.name}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.tenantDetails.email')}
              value={tenant.email}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.tenantDetails.phone')}
              value={tenant.phone}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.tenantDetails.addressInformation')}
          </Typography>
        
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label={t('modals.tenantDetails.address')}
              value={tenant.address}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <TextField
              label={t('modals.tenantDetails.address2')}
              value={tenant.address2}
              fullWidth
              variant="outlined"
              InputProps={{ readOnly: true }}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.tenantDetails.city')}
                value={tenant.city}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.tenantDetails.state')}
                value={tenant.state}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.tenantDetails.zipCode')}
                value={tenant.zip}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.tenantDetails.country')}
                value={tenant.country}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.tenantDetails.region')}
                value={tenant.region}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.tenantDetails.additionalInformation')}
          </Typography>
        
          
          <TextField
            label={t('modals.tenantDetails.additionalInfo')}
            value={tenant.additionalInfo}
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            InputProps={{ readOnly: true }}
          />
        </Box>

        <Box sx={{ mb: 2 }}>
         <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            {t('modals.tenantDetails.metadata')}
          </Typography>
          
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.tenantDetails.id')}
                value={tenant.id}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.tenantDetails.searchText')}
                value={tenant.searchText}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label={t('modals.tenantDetails.createdTime')}
                value={formatTimestamp(tenant.createdTime)}
                fullWidth
                variant="outlined"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label={t('modals.tenantDetails.updatedTime')}
                value={formatTimestamp(tenant.updatedTime)}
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
