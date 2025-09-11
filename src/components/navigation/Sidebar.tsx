import React, { memo } from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Box,
} from '@mui/material';
import {
  Home as HomeIcon,
  Contacts as ContactsIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Sensors as SensorsIcon,
  Dashboard as DashboardIcon,
  History as HistoryIcon,
  DeviceHub as DeviceHubIcon,
  Terminal as TerminalIcon,
  Alarm as AlarmIcon,
  Analytics as AnalyticsIcon,
  Widgets as WidgetsIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { NAVIGATION_ITEMS, ROLE_NAVIGATION_ITEMS, DRAWER_WIDTH, DRAWER_COLLAPSED_WIDTH } from '../../constants/navigation';
import { useRole } from '../../hooks/useRole';

const iconComponents: Record<string, React.ComponentType> = {
  Home: HomeIcon,
  Contacts: ContactsIcon,
  Business: BusinessIcon,
  People: PeopleIcon,
  Sensors: SensorsIcon,
  Dashboard: DashboardIcon,
  History: HistoryIcon,
  DeviceHub: DeviceHubIcon,
  Terminal: TerminalIcon,
  Alarm: AlarmIcon,
  Analytics: AnalyticsIcon,
  Widgets: WidgetsIcon,
  Settings: SettingsIcon,
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  variant?: 'permanent' | 'persistent' | 'temporary';
  collapsed?: boolean;
}

const SidebarComponent: React.FC<SidebarProps> = ({ open, onClose, variant = 'permanent', collapsed = false }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = useRole();

  // Filter navigation items based on user role
  const getFilteredNavigationItems = () => {
    if (!role) return [];

    const allowedItemIds = ROLE_NAVIGATION_ITEMS[role] || [];
    return NAVIGATION_ITEMS.filter((item) => allowedItemIds.includes(item.id));
  };

  const filteredNavigationItems = getFilteredNavigationItems();

  const handleNavigation = (path: string) => {
    navigate(path);
    if (variant === 'temporary') {
      onClose();
    }
  };

  // Calculate effective drawer width
  const getEffectiveDrawerWidth = () => {
    return collapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH;
  };

  const effectiveDrawerWidth = getEffectiveDrawerWidth();

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar>
        <Typography 
          variant="h6" 
          component="div" 
          sx={{ 
            color: 'white', 
            fontWeight: 'bold',
            display: collapsed ? 'none' : 'block',
            transition: 'opacity 0.2s ease-in-out'
          }}
        >
          AWARE
        </Typography>
        {collapsed && (
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <Typography 
              variant="h6" 
              component="div" 
              sx={{ 
                color: 'white', 
                fontWeight: 'bold',
                fontSize: '1.2rem'
              }}
            >
              A
            </Typography>
          </Box>
        )}
      </Toolbar>

      <List sx={{ flexGrow: 1, pt: 2 }}>
        {filteredNavigationItems.map((item) => {
          const IconComponent = iconComponents[item.icon];
          const isActive = location.pathname === item.path;

          return (
            <ListItem key={item.id} disablePadding>
              <ListItemButton
                selected={isActive}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  mx: 1,
                  borderRadius: 1,
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  px: collapsed ? 1 : 2,
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    '&:hover': {
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                    },
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  },
                }}
                title={collapsed ? t(item.label) : undefined}
              >
                <ListItemIcon sx={{ 
                  color: 'white', 
                  minWidth: collapsed ? 'auto' : 40,
                  justifyContent: 'center'
                }}>
                  <IconComponent />
                </ListItemIcon>
                {!collapsed && (
                  <ListItemText
                    primary={t(item.label)}
                    sx={{
                      color: 'white',
                      '& .MuiTypography-root': {
                        fontWeight: isActive ? 600 : 400,
                      },
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  // Don't render the drawer at all when it's temporary and closed
  if (variant === 'temporary' && !open) {
    return null;
  }

  return (
    <Drawer
      variant={variant}
      open={open}
      onClose={onClose}
      sx={{
        width: effectiveDrawerWidth,
        flexShrink: 0,
        // Apply pointer-events fix to the entire Drawer root
        ...(variant === 'temporary' &&
          !open && {
            pointerEvents: 'none',
            visibility: 'hidden',
          }),
        '& .MuiDrawer-paper': {
          width: effectiveDrawerWidth,
          boxSizing: 'border-box',
          backgroundColor: '#1e1e1e',
          borderRight: 'none',
          transition: 'width 0.3s ease-in-out',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};

export const Sidebar = memo(SidebarComponent);
Sidebar.displayName = `memo(${SidebarComponent.displayName})`;
