import { useMediaQuery, useTheme } from '@mui/material';

/**
 * Custom hook to provide responsive breakpoint utilities
 * Centralizes media queries for consistent responsive behavior
 */
export const useBreakpoints = () => {
  const theme = useTheme();

  return {
    // Mobile: screens smaller than 'md' (< 900px by default)
    isMobile: useMediaQuery(theme.breakpoints.down('md')),
    
    // Tablet: screens between 'md' and 'lg' (900px - 1200px by default)
    isTablet: useMediaQuery(theme.breakpoints.between('md', 'lg')),
    
    // Desktop: screens 'lg' and up (>= 1200px by default)
    isDesktop: useMediaQuery(theme.breakpoints.up('lg')),
    
    // Extra small: screens smaller than 'sm' (< 600px by default)
    isExtraSmall: useMediaQuery(theme.breakpoints.down('sm')),
    
    // Small: screens between 'sm' and 'md' (600px - 900px by default)
    isSmall: useMediaQuery(theme.breakpoints.between('sm', 'md')),
    
    // Large: screens 'lg' and up (>= 1200px by default)
    isLarge: useMediaQuery(theme.breakpoints.up('lg')),
    
    // Extra large: screens 'xl' and up (>= 1536px by default)
    isExtraLarge: useMediaQuery(theme.breakpoints.up('xl')),
    
    // Utility functions for common responsive patterns
    isMobileOrTablet: useMediaQuery(theme.breakpoints.down('lg')),
    isTabletOrDesktop: useMediaQuery(theme.breakpoints.up('md')),
  };
};