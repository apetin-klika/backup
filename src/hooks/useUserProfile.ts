import { useTranslation } from 'react-i18next';
import { formatRole, getRoleStyle } from '../utils/roleFormatUtils';
import type { Profile } from '../types/profile';

/**
 * Hook for formatting user profile information consistently across the application
 * Provides formatted display values and styling information for user data
 */
export const useUserProfile = () => {
  const { t } = useTranslation();

  /**
   * Get formatted user display information
   * @param profile - User profile data
   * @returns Object with formatted display values
   */
  const getFormattedProfile = (profile: Profile | undefined) => {
    if (!profile) {
      return {
        fullName: '',
        displayRole: '',
        roleStyle: getRoleStyle(undefined),
        initials: '',
      };
    }

    const firstName = profile.firstName || '';
    const lastName = profile.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim();
    const displayRole = formatRole(profile.role, t);
    const roleStyle = getRoleStyle(profile.role);
    const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

    return {
      fullName,
      displayRole,
      roleStyle,
      initials,
    };
  };

  /**
   * Format date for display
   * @param dateString - ISO date string
   * @param options - Intl.DateTimeFormatOptions
   * @returns Formatted date string
   */
  const formatDate = (
    dateString: string,
    options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  ) => {
    // TODO: Move to utility function
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return {
    getFormattedProfile,
    formatDate,
    formatRole: (role: string | undefined) => formatRole(role, t),
    getRoleStyle,
  };
};
