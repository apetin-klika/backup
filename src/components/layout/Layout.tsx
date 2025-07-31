import React, { useEffect, useState } from 'react';
import { Box, Toolbar, useTheme } from '@mui/material';
import { Sidebar } from '../navigation/Sidebar';
import { TopBar } from '../navigation/TopBar';
import { DRAWER_WIDTH } from '../../constants/navigation';
import { useBreakpoints } from '../../hooks/useBreakpoints';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const theme = useTheme();
  const { isMobile } = useBreakpoints();
  const [drawerOpen, setDrawerOpen] = useState(!isMobile);

  // Keep drawer state in sync when screen size changes
  useEffect(() => {
    setDrawerOpen(!isMobile);
  }, [isMobile]);

  const handleDrawerToggle = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleDrawerClose = () => {
    if (isMobile) {
      setDrawerOpen(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Top Navigation Bar */}
      <TopBar onMenuClick={handleDrawerToggle} drawerOpen={drawerOpen && !isMobile} />

      {/* Sidebar Navigation */}
      <Sidebar open={drawerOpen} onClose={handleDrawerClose} variant={isMobile ? 'temporary' : 'permanent'} />

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: isMobile || !drawerOpen ? '100%' : `calc(100% - ${DRAWER_WIDTH}px)`,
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
        <Box sx={{ p: 3 }}>{children}</Box>
      </Box>
    </Box>
  );
};
