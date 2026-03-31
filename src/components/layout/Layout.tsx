import React from 'react';
import { Box, useTheme } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { Sidebar } from '../navigation/Sidebar';
import { TopBar } from '../navigation/TopBar';
import { GlobalAlarmBanner } from '../common/GlobalAlarmBanner';
import { DRAWER_WIDTH, DRAWER_COLLAPSED_WIDTH } from '../../utils/navigationUtils';
import { useBreakpoints } from '../../hooks/useBreakpoints';
import { useSidebarState } from '../../hooks/useSidebarState';

// Match TopBar height
const TOOLBAR_HEIGHT = 56;

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const theme = useTheme();
  const location = useLocation();
  const { isMobile } = useBreakpoints();
  const { drawerOpen, drawerCollapsed, setDrawerOpen, setDrawerCollapsed } = useSidebarState(isMobile);

  // Check if current route is a device dashboard
  const isDeviceDashboard = /^\/dashboards\/[^/]+\/devices\/[^/]+$/.test(location.pathname);

  const handleDrawerToggle = () => {
    if (isMobile) {
      setDrawerOpen(!drawerOpen);
    } else {
      // On desktop, toggle between collapsed and expanded
      setDrawerCollapsed(!drawerCollapsed);
    }
  };

  const handleDrawerClose = () => {
    if (isMobile) {
      setDrawerOpen(false);
    }
  };

  // Calculate effective drawer width
  const getDrawerWidth = () => {
    if (isMobile) return 0; // Mobile: sidebar overlays, no margin needed
    // Desktop: sidebar always visible, either collapsed or expanded
    return drawerCollapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH;
  };

  const effectiveDrawerWidth = getDrawerWidth();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Top Navigation Bar */}
      <TopBar
        onMenuClick={handleDrawerToggle}
        drawerCollapsed={drawerCollapsed && !isMobile}
      />

      {/* Sidebar Navigation */}
      <Sidebar
        open={drawerOpen}
        onClose={handleDrawerClose}
        variant={isMobile ? 'temporary' : 'permanent'}
        collapsed={drawerCollapsed && !isMobile}
      />

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
          width: `calc(100% - ${effectiveDrawerWidth}px)`,
          backgroundColor: '#f5f5f5',
          minHeight: '100vh',
          transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
        }}
      >
        {/* Spacer for fixed TopBar */}
        <Box sx={{ height: TOOLBAR_HEIGHT, flexShrink: 0 }} />

        <GlobalAlarmBanner />

        {/* Page Content */}
        <Box sx={{ p: isDeviceDashboard ? 1 : 3, flexGrow: 1 }}>{children}</Box>
      </Box>
    </Box>
  );
};
