import React, { memo } from 'react';
import {
  ListItem,
  ListItemButton,
  IconButton,
  Typography,
  Box,
  Chip,
} from '@mui/material';
import { Delete as DeleteIcon, Public as PublicIcon, Lock as PrivateIcon } from '@mui/icons-material';
import type { Customer } from '../../types/customer';

interface CustomerListItemProps {
  customer: Customer;
  onClick: (customer: Customer) => void;
  onDelete: (customerId: string) => void;
}

const CustomerListItemComponent: React.FC<CustomerListItemProps> = ({
  customer,
  onClick,
  onDelete,
}) => {
  const handleClick = () => {
    onClick(customer);
  };

  const handleDelete = (event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent triggering the onClick
    onDelete(customer.id);
  };

  return (
    <ListItem
      disablePadding
      sx={{
        border: '1px solid #e0e0e0',
        borderRadius: 1,
        mb: 1,
        backgroundColor: 'white',
        '&:hover': {
          backgroundColor: '#f5f5f5',
          borderColor: '#1976d2',
        },
      }}
    >
      <ListItemButton
        onClick={handleClick}
        sx={{
          px: 2,
          py: 1.5,
          borderRadius: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
      >
        {/* Header with title, visibility status, and delete button */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
            <Typography variant="h6" component="span" sx={{ fontWeight: 500, flex: 1, minWidth: 0 }}>
              {customer.title || 'Untitled Customer'}
            </Typography>
            <Chip
              icon={customer.public ? <PublicIcon fontSize="small" /> : <PrivateIcon fontSize="small" />}
              label={customer.public ? 'Public' : 'Private'}
              size="small"
              variant="outlined"
              sx={{
                height: 24,
                fontSize: '0.75rem',
                color: customer.public ? 'success.main' : 'warning.main',
                borderColor: customer.public ? 'success.main' : 'warning.main',
              }}
            />
          </Box>
          <IconButton
            onClick={handleDelete}
            size="small"
            sx={{
              color: 'action.disabled',
              flexShrink: 0,
              ml: 1,
              '&:hover': {
                backgroundColor: 'error.light',
                color: 'white',
              },
            }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Customer details */}
        <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {customer.name && (
            <Typography variant="body2" sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
              {customer.name}
            </Typography>
          )}
          {(customer.city || customer.state || customer.country) && (
            <Typography variant="body2" sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
              {[customer.city, customer.state, customer.country].filter(Boolean).join(', ')}
            </Typography>
          )}
        </Box>
      </ListItemButton>
    </ListItem>
  );
};

export const CustomerListItem = memo(CustomerListItemComponent);
CustomerListItem.displayName = `memo(${CustomerListItemComponent.displayName})`;
