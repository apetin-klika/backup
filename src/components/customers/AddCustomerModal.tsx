import React, { memo, useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  TextField,
  Box,
  Button,
  FormControlLabel,
  Switch,
  MenuItem,
  Typography,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import type { Customer } from '../../types/customer';
import type { UserRole } from '../../types/auth';

interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (customer: Omit<Customer, 'id' | 'createdTime' | 'updatedTime' | 'searchText'>) => void;
  availableTenants: Array<{ id: string; title: string }>;
  userRole?: UserRole;
  userTenantId?: string;
}

const AddCustomerModalComponent: React.FC<AddCustomerModalProps> = ({
  open,
  onClose,
  onSave,
  availableTenants,
  userRole = 'TENANT_ADMIN',
  userTenantId,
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
    additionalInfo: '',
    tenantId: userRole === 'TENANT_ADMIN' ? (userTenantId || '') : '',
    public: false,
  });

  // Reset form when modal opens and set tenantId for TENANT_ADMIN
  useEffect(() => {
    if (open) {
      setFormData({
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
        additionalInfo: '',
        tenantId: userRole === 'TENANT_ADMIN' ? (userTenantId || '') : '',
        public: false,
      });
    }
  }, [open, userRole, userTenantId]);

  const handleChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = field === 'public' ? event.target.checked : event.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    const customerData = {
      ...formData,
      // Convert empty strings to null to match the database schema
      title: formData.title || null,
      name: formData.name || null,
      email: formData.email || null,
      phone: formData.phone || null,
      address: formData.address || null,
      address2: formData.address2 || null,
      city: formData.city || null,
      state: formData.state || null,
      zip: formData.zip || null,
      country: formData.country || null,
      additionalInfo: formData.additionalInfo || null,
      public: formData.public,
    };
    
    onSave(customerData);
    onClose();
  };

  const handleCancel = () => {
    // Reset form data
    setFormData({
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
      additionalInfo: '',
      tenantId: userRole === 'TENANT_ADMIN' ? (userTenantId || '') : '',
      public: false,
    });
    onClose();
  };

  const isFormValid = formData.tenantId && (formData.title || formData.name);

  return (
    <Dialog
      open={open}
      onClose={() => {}} // Disable closing on backdrop click
      maxWidth="md"
      fullWidth
      disableRestoreFocus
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
        Add New Customer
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
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            Required Information
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
            {userRole === 'SYS_ADMIN' && (
              <TextField
                select
                label="Tenant"
                value={formData.tenantId}
                onChange={handleChange('tenantId')}
                fullWidth
                variant="outlined"
                required
                helperText="Select the tenant organization this customer belongs to"
              >
                {availableTenants.map((tenant) => (
                  <MenuItem key={tenant.id} value={tenant.id}>
                    {tenant.title}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              label="Title"
              value={formData.title}
              onChange={handleChange('title')}
              fullWidth
              variant="outlined"
              helperText="Organization or customer title"
            />
            <TextField
              label="Name"
              value={formData.name}
              onChange={handleChange('name')}
              fullWidth
              variant="outlined"
              helperText="Customer name or department"
            />
            <TextField
              label="Email"
              value={formData.email}
              onChange={handleChange('email')}
              fullWidth
              variant="outlined"
              type="email"
            />
            <TextField
              label="Phone"
              value={formData.phone}
              onChange={handleChange('phone')}
              fullWidth
              variant="outlined"
            />
          </Box>
          
          <FormControlLabel
            control={
              <Switch
                checked={formData.public}
                onChange={handleChange('public')}
                color="primary"
              />
            }
            label="Public Customer"
            sx={{ mt: 1 }}
          />
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            Address Information
          </Typography>
          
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
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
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
            </Box>
          </Box>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
            Additional Information
          </Typography>
          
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
          disabled={!isFormValid}
          sx={{ textTransform: 'none', ml: 2 }}
        >
          Add Customer
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const AddCustomerModal = memo(AddCustomerModalComponent);
AddCustomerModal.displayName = 'AddCustomerModal';
