import { useState, useEffect, useRef } from 'react';

const SIDEBAR_COLLAPSED_KEY = 'sidebar-collapsed-preference';

interface UseSidebarStateReturn {
  drawerOpen: boolean;
  drawerCollapsed: boolean;
  setDrawerOpen: (open: boolean) => void;
  setDrawerCollapsed: (collapsed: boolean) => void;
}

/**
 * Custom hook to manage sidebar state with localStorage persistence
 * Remembers user's preference for collapsed/expanded state
 */
export const useSidebarState = (isMobile: boolean): UseSidebarStateReturn => {
  // Track previous mobile state to detect transitions
  const prevIsMobileRef = useRef<boolean>(isMobile);
  
  // Get saved preference from localStorage
  const getSavedCollapsedPreference = (): boolean => {
    const savedPreference = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return savedPreference === 'true';
  };

  // Initialize state from localStorage or defaults
  const [drawerOpen, setDrawerOpenState] = useState<boolean>(() => !isMobile);
  const [drawerCollapsed, setDrawerCollapsedState] = useState<boolean>(() => {
    if (isMobile) return false;
    return getSavedCollapsedPreference();
  });

  // Persist collapsed preference to localStorage whenever it changes (only on desktop)
  useEffect(() => {
    if (!isMobile && drawerOpen) {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, drawerCollapsed.toString());
    }
  }, [drawerCollapsed, isMobile, drawerOpen]);

  // Handle screen size transitions
  useEffect(() => {
    const prevIsMobile = prevIsMobileRef.current;
    
    // Detect transition from desktop to mobile
    if (!prevIsMobile && isMobile) {
      // Moving to mobile: close drawer, but keep collapsed state in memory (don't reset it)
      setDrawerOpenState(false);
      // Don't change drawerCollapsed - it will be used when returning to desktop
    }
    
    // Detect transition from mobile to desktop
    if (prevIsMobile && !isMobile) {
      // Moving to desktop: open drawer and restore the saved collapsed preference
      setDrawerOpenState(true);
      const savedPreference = getSavedCollapsedPreference();
      setDrawerCollapsedState(savedPreference);
    }
    
    // Update ref for next comparison
    prevIsMobileRef.current = isMobile;
  }, [isMobile]);

  const setDrawerOpen = (open: boolean) => {
    setDrawerOpenState(open);
  };

  const setDrawerCollapsed = (collapsed: boolean) => {
    setDrawerCollapsedState(collapsed);
  };

  return {
    drawerOpen,
    drawerCollapsed,
    setDrawerOpen,
    setDrawerCollapsed,
  };
};
