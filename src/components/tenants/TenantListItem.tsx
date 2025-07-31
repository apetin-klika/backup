import React, { memo } from 'react';
import {
  ListItem,
  ListItemButton,
  IconButton,
  Typography,
  Box,
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import type { Tenant } from '../../types/tenant';

interface TenantListItemProps {
  tenant: Tenant;
  onClick: (tenant: Tenant) => void;
  onDelete: (tenantId: string) => void;
}

const TenantListItemComponent: React.FC<TenantListItemProps> = ({
  tenant,
  onClick,
  onDelete,
}) => {
  const handleClick = () => {
    onClick(tenant);
  };

  const handleDelete = (event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent triggering the onClick
    onDelete(tenant.id);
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
        {/* Header with title and delete button */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 2 }}>
          <Typography variant="h6" component="span" sx={{ fontWeight: 500, flex: 1, minWidth: 0 }}>
            {tenant.title}
          </Typography>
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

        {/* Address information */}
        <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
          <Typography variant="body2" sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
            {tenant.city}, {tenant.state} • {tenant.country}
          </Typography>
        </Box>
      </ListItemButton>
    </ListItem>
  );
};

export const TenantListItem = memo(TenantListItemComponent);
TenantListItem.displayName = `memo(${TenantListItemComponent.displayName})`;
