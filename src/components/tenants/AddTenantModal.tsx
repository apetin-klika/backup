import React, { memo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  TextField,
  Box,
  Button,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import type { Tenant } from '../../types/tenant';

interface AddTenantModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (tenant: Omit<Tenant, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => void;
}

const AddTenantModalComponent: React.FC<AddTenantModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    title: '',
    name: '',
    email: '',
    phone: '',
    address: '',
    address2: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    region: '',
    additionalInfo: '',
  });

  const handleChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value,
    }));
  };

  const handleSave = () => {
    onSave(formData);
    // Do not clear formData to allow user to reopen and continue if needed
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={() => {}} // Disable closing on backdrop click
      maxWidth="md"
      fullWidth
      disableRestoreFocus
      // Keep mounted to preserve entered values on rerenders/visibility toggles
      keepMounted
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: '60vh',
        },
      }}
    >
      <DialogTitle
        gutterBottom={false}
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
          fontSize: '1.5rem',
          fontWeight: 500,
        }}
      >
        Add New Tenant
        <IconButton
          onClick={handleCancel}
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
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2, mt: 2 }}>
            <TextField
              label="Title"
              value={formData.title}
              onChange={handleChange('title')}
              fullWidth
              variant="outlined"
              required
            />
            <TextField
              label="Name"
              value={formData.name}
              onChange={handleChange('name')}
              fullWidth
              variant="outlined"
              required
            />
            <TextField
              label="Email"
              value={formData.email}
              onChange={handleChange('email')}
              fullWidth
              variant="outlined"
              type="email"
              required
            />
            <TextField
              label="Phone"
              value={formData.phone}
              onChange={handleChange('phone')}
              fullWidth
              variant="outlined"
            />
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Address"
              value={formData.address}
              onChange={handleChange('address')}
              fullWidth
              variant="outlined"
            />
            <TextField
              label="Address 2"
              value={formData.address2}
              onChange={handleChange('address2')}
              fullWidth
              variant="outlined"
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField
                label="City"
                value={formData.city}
                onChange={handleChange('city')}
                fullWidth
                variant="outlined"
              />
              <TextField
                label="State"
                value={formData.state}
                onChange={handleChange('state')}
                fullWidth
                variant="outlined"
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
              <TextField
                label="ZIP Code"
                value={formData.zip}
                onChange={handleChange('zip')}
                fullWidth
                variant="outlined"
              />
              <TextField
                label="Country"
                value={formData.country}
                onChange={handleChange('country')}
                fullWidth
                variant="outlined"
              />
              <TextField
                label="Region"
                value={formData.region}
                onChange={handleChange('region')}
                fullWidth
                variant="outlined"
              />
            </Box>
          </Box>
        </Box>

        <Box sx={{ mb: 2 }}>
          <TextField
            label="Additional Information"
            value={formData.additionalInfo}
            onChange={handleChange('additionalInfo')}
            fullWidth
            multiline
            rows={3}
            variant="outlined"
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button
          onClick={handleCancel}
          variant="outlined"
          sx={{ textTransform: 'none' }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!formData.title || !formData.name || !formData.email}
          sx={{ textTransform: 'none', ml: 2 }}
        >
          Add Tenant
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const AddTenantModal = memo(AddTenantModalComponent);
AddTenantModal.displayName = 'AddTenantModal';
