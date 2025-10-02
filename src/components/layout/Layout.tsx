import React, { useEffect, useState } from 'react';
import { Box, Toolbar, useTheme } from '@mui/material';
import { Sidebar } from '../navigation/Sidebar';
import { TopBar } from '../navigation/TopBar';
import { DRAWER_WIDTH, DRAWER_COLLAPSED_WIDTH } from '../../constants/navigation';
import { useBreakpoints } from '../../hooks/useBreakpoints';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const theme = useTheme();
  const { isMobile } = useBreakpoints();
  const [drawerOpen, setDrawerOpen] = useState(!isMobile);
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);

  // Keep drawer state in sync when screen size changes
  useEffect(() => {
    setDrawerOpen(!isMobile);
    // Reset collapsed state on mobile
    if (isMobile) {
      setDrawerCollapsed(false);
    }
  }, [isMobile]);

  const handleDrawerToggle = () => {
    if (isMobile) {
      setDrawerOpen(!drawerOpen);
    } else {
      // On desktop, toggle between collapsed and expanded
      if (drawerOpen && !drawerCollapsed) {
        setDrawerCollapsed(true);
      } else if (drawerOpen && drawerCollapsed) {
        setDrawerCollapsed(false);
      } else {
        setDrawerOpen(true);
        setDrawerCollapsed(false);
      }
    }
  };

  const handleDrawerClose = () => {
    if (isMobile) {
      setDrawerOpen(false);
    }
  };

  // Calculate effective drawer width
  const getDrawerWidth = () => {
    if (isMobile || !drawerOpen) return 0;
    return drawerCollapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH;
  };

  const effectiveDrawerWidth = getDrawerWidth();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Top Navigation Bar */}
      <TopBar
        onMenuClick={handleDrawerToggle}
        drawerOpen={drawerOpen && !isMobile}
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
        <Toolbar />

        {/* Page Content */}
        <Box sx={{ height: '100%', p: 3 }}>{children}</Box>
      </Box>
    </Box>
  );
};
