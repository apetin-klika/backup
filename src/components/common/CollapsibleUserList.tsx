import React from 'react';
import { Box, Typography, IconButton, Chip } from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { formatRole } from '../../utils/roleFormatUtils';

// UserDropdownItem type matches the API response from useGetUsersForDropdownQuery
type UserDropdownItem = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  customerId?: string | null;
};

interface CollapsibleUserListProps {
  userIds: string[];
  userIdToUserMap: Map<string, UserDropdownItem>;
  isExpanded: boolean;
  onToggle: () => void;
  showRoles?: boolean;
  emptyText?: string;
  deviceCustomerId?: string | null;
  currentUserCustomerId?: string | null;
}

/**
 * A reusable collapsible list component for displaying users.
 * Shows a count summary when collapsed, and chips with user details when expanded.
 * 
 * @param userIds - Array of user IDs to display
 * @param userIdToUserMap - Map of user ID to user object for lookup
 * @param isExpanded - Whether the list is currently expanded
 * @param onToggle - Callback to toggle expansion state
 * @param showRoles - Whether to show user roles in the chips (default: true)
 * @param emptyText - Text to show when no users (default: "—")
 * @param deviceCustomerId - The customerId of the device (for cross-customer check)
 * @param currentUserCustomerId - The customerId of the current user (for cross-customer check)
 */
export const CollapsibleUserList: React.FC<CollapsibleUserListProps> = ({
  userIds,
  userIdToUserMap,
  isExpanded,
  onToggle,
  showRoles = true,
  emptyText = '—',
  deviceCustomerId,
}) => {
  const { t } = useTranslation();

  // Handle empty list
  if (!userIds || userIds.length === 0) {
    return <Typography color="text.secondary">{emptyText}</Typography>;
  }

  return (
    <Box>
      {/* Collapsible Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          cursor: 'pointer',
          mb: isExpanded ? 0.5 : 0,
        }}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {userIds.length}{' '}
          {userIds.length === 1 ? t('common.userSingular') : t('common.usersPlural')}
        </Typography>
        <IconButton size="small" sx={{ p: 0 }}>
          {isExpanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
        </IconButton>
      </Box>

      {/* Expanded Content */}
      {isExpanded && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
          {userIds.map((userId) => {
            const user = userIdToUserMap.get(userId);
            
            // Check if user is unknown (not in map OR is a placeholder with email === id)
            const isUnknownUser = !user || (user.email === user.id && !user.firstName && !user.lastName);
            
            // Check if device and user belong to different customers
            // If deviceCustomerId is set and user has a different customerId, show as unknown
            const isCrossCustomer = deviceCustomerId && user?.customerId && deviceCustomerId !== user.customerId;
            
            // Check if user has an invalid role for alert recipients
            // Only CUSTOMER_MANAGER and CUSTOMER_USER should be shown
            const hasInvalidRole = user?.role && user.role !== 'CUSTOMER_MANAGER' && user.role !== 'CUSTOMER_USER';
            
            // If user is unknown, from a different customer, or has invalid role, show "Unknown User"
            if (isUnknownUser || isCrossCustomer || hasInvalidRole) {
              return (
                <Chip
                  key={userId}
                  label={t('common.unknownUser')}
                  size="small"
                  variant="outlined"
                  color="default"
                  sx={{ opacity: 0.6 }}
                />
              );
            }

            // Build label with user info
            const fullName = `${user.firstName} ${user.lastName}`.trim();
            const displayName = fullName || user.email;
            const roleFormatted = showRoles ? formatRole(user.role, t) : null;
            const label = roleFormatted ? `${displayName} (${roleFormatted})` : displayName;

            return (
              <Chip
                key={userId}
                label={label}
                size="small"
                variant="outlined"
              />
            );
          })}
        </Box>
      )}
    </Box>
  );
};
