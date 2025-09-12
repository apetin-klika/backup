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
    
    // Create a deep copy of navigation items to avoid mutating the original array
    const navigationItemsCopy = NAVIGATION_ITEMS.map(item => ({
      ...item,
      children: item.children ? [...item.children] : undefined
    }));
    
    return navigationItemsCopy.filter((item) => {
      // Check if the parent item is allowed
      if (allowedItemIds.includes(item.id)) {
        // If it has children, filter them as well
        if (item.children) {
          item.children = item.children.filter(child => allowedItemIds.includes(child.id));
        }
        return true;
      }
      return false;
    });
  };

  const filteredNavigationItems = getFilteredNavigationItems();

  const handleNavigation = (path: string) => {
    navigate(path);
    if (variant === 'temporary') {
      onClose();
    }
  };

  const handleParentClick = (item: any) => {
    handleNavigation(item.path);
  };

  // Calculate effective drawer width
  const getEffectiveDrawerWidth = () => {
    return collapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH;
  };

  const effectiveDrawerWidth = getEffectiveDrawerWidth();

  const renderNavigationItem = (item: any, isChild = false) => {
    const IconComponent = iconComponents[item.icon];
    const isActive = location.pathname === item.path;
    const hasChildren = item.children && item.children.length > 0;

    return (
      <React.Fragment key={item.id}>
        <ListItem disablePadding>
          <ListItemButton
            selected={isActive}
            onClick={() => isChild ? handleNavigation(item.path) : handleParentClick(item)}
            sx={{
              mx: 1,
              borderRadius: 1,
              justifyContent: collapsed ? 'center' : 'flex-start',
              px: collapsed ? 1 : isChild ? 3 : 2,
              ml: isChild ? 0 : 1,
              mr: isChild ? 0 : 1,
              '&.Mui-selected': {
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.25)'
                },
              },
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.25)',
              },
            }}
            title={collapsed ? t(item.label) : undefined}
          >
            <ListItemIcon sx={{ 
              color: isChild ? 'rgba(255, 255, 255, 0.8)' : 'white', 
              minWidth: collapsed ? 'auto' : 40,
              justifyContent: 'center'
            }}>
              <IconComponent />
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary={t(item.label)}
                sx={{
                  color: isChild ? 'rgba(255, 255, 255, 0.9)' : 'white',
                  '& .MuiTypography-root': {
                    fontWeight: isActive ? 600 : isChild ? 400 : 500,
                    fontSize: isChild ? '0.875rem' : '1rem',
                  },
                }}
              />
            )}
          </ListItemButton>
        </ListItem>
        
        {/* Always show children if they exist */}
        {hasChildren && (
          <List component="div" disablePadding sx={{
            mr: collapsed ? 1 : 3,
            ml: collapsed ? 1 : 3,
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            borderRadius: 1,
          }}>
            {item.children.map((child: any) => renderNavigationItem(child, true))}
          </List>
        )}
      </React.Fragment>
    );
  };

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
        {filteredNavigationItems.map((item) => renderNavigationItem(item))}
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
