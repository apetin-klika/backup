import type { TFunction } from 'i18next';

/**
 * User role types supported by the system
 */
export type UserRole = 
  | 'SYS_ADMIN'
  | 'TENANT_ADMIN' 
  | 'CUSTOMER_USER';

/**
 * Checks if a string is a valid user role
 */
export const isValidRole = (role: string): role is UserRole => {
  const validRoles: UserRole[] = [
    'SYS_ADMIN',
    'TENANT_ADMIN',
    'CUSTOMER_USER',
  ];
  return validRoles.includes(role as UserRole);
};

/**
 * Formats a role string into a user-friendly label using i18n translations
 * @param role - The role string from the API
 * @param t - The translation function from react-i18next
 * @returns Formatted role label or the original role if no translation exists
 */
export const formatRole = (role: string | undefined, t: TFunction): string => {
  if (!role) {
    return t('common.unknown', 'Unknown');
  }

  // Check if we have a translation for this role
  const translationKey = `profile.roles.${role}`;
  const translatedRole = t(translationKey);
  
  // If the translation key doesn't exist, t() returns the key itself
  // In that case, return a formatted version of the original role
  if (translatedRole === translationKey) {
    // Convert SNAKE_CASE to Title Case as fallback
    return role
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  return translatedRole;
};

/**
 * Gets role-specific styling information for UI components
 * @param role - The role string from the API
 * @returns Object with color and variant information for Material-UI components
 */
export const getRoleStyle = (role: string | undefined) => {
  switch (role) {
    case 'SYS_ADMIN':
      return {
        color: 'error' as const,
        backgroundColor: 'error.light',
        variant: 'filled' as const,
      };
    case 'TENANT_ADMIN':
      return {
        color: 'warning' as const,
        backgroundColor: 'warning.light',
        variant: 'filled' as const,
      };
    case 'CUSTOMER_USER':
      return {
        color: 'primary' as const,
        backgroundColor: 'primary.light',
        variant: 'filled' as const,
      };
    default:
      return {
        color: 'default' as const,
        backgroundColor: 'grey.200',
        variant: 'outlined' as const,
      };
  }
};