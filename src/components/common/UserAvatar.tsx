import React from 'react';
import { Avatar } from '@mui/material';
import { useGetUserProfileQuery } from '../../store/api/userApi';
import { useUserProfile } from '../../hooks/useUserProfile';

interface UserAvatarProps {
  /** Size of the avatar in pixels */
  size?: number;
  /** Optional override for the profile picture URL */
  profilePictureUrl?: string;
  /** Optional override for user's first name */
  firstName?: string;
  /** Optional override for user's last name */
  lastName?: string;
  /** Additional sx prop for Avatar styling */
  sx?: Record<string, any>;
}

/**
 * Reusable user avatar component that displays:
 * 1. Profile picture if available
 * 2. User initials as fallback (if no picture)
 * 
 * If no override props are provided, it fetches the current user's profile automatically.
 */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  size = 32,
  profilePictureUrl,
  firstName,
  lastName,
  sx = {},
}) => {
  // Fetch user profile only if no overrides provided
  const { data: userProfile } = useGetUserProfileQuery(undefined, {
    skip: !!(profilePictureUrl || (firstName && lastName)),
  });

  const { getFormattedProfile } = useUserProfile();
  
  // Use provided props or fall back to fetched profile
  const effectiveFirstName = firstName || userProfile?.firstName || '';
  const effectiveLastName = lastName || userProfile?.lastName || '';
  const effectiveProfilePictureUrl = profilePictureUrl || userProfile?.profilePictureUrl;
  
  const { initials } = getFormattedProfile(
    firstName || lastName
      ? { firstName: effectiveFirstName, lastName: effectiveLastName } as any
      : userProfile
  );

  return (
    <Avatar
      src={effectiveProfilePictureUrl}
      alt={`${effectiveFirstName} ${effectiveLastName}`.trim()}
      sx={{
        width: size,
        height: size,
        bgcolor: 'primary.main',
        fontSize: `${size * 0.4}px`,
        fontWeight: 500,
        ...sx,
      }}
    >
      {!effectiveProfilePictureUrl && initials}
    </Avatar>
  );
};
