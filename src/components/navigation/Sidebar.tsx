import React, { memo, useState, useEffect } from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  IconButton,
  useTheme,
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
  Settings as SettingsIcon,
  Close as CloseIcon,
  EditNotifications as EditNotificationsIcon,
  Notifications as NotificationsIcon,
  Place as PlaceIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import {
  ROLE_NAVIGATION_ITEMS,
  NAVIGATION_ITEMS,
  DRAWER_WIDTH,
  DRAWER_COLLAPSED_WIDTH,
  getNavigationItemsWithDeviceContext,
  getNavigationItemsWithCustomerContext,
  extractDeviceIdFromPath,
  extractCustomerIdFromPath,
  isInDeviceContextMode,
  isInCustomerContextMode,
} from '../../utils/navigationUtils';
import { useRole } from '../../hooks/useRole';

// Match TopBar height
const TOOLBAR_HEIGHT = 56;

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
  Settings: SettingsIcon,
  EditNotifications: EditNotificationsIcon,
  Notifications: NotificationsIcon,
  Place: PlaceIcon,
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
  const theme = useTheme();

  // State to track which parent items are expanded (collapsed by default)
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({
    activityCenter: false, // Activity Center is collapsed by default
  });

  // Auto-expand Activity Center when navigating to a child page
  useEffect(() => {
    const activityCenterItem = NAVIGATION_ITEMS.find((item) => item.id === 'activityCenter');
    if (activityCenterItem?.children) {
      const isChildActive = activityCenterItem.children.some((child) => location.pathname === child.path);
      if (isChildActive && !expandedItems.activityCenter) {
        setExpandedItems((prev) => ({ ...prev, activityCenter: true }));
      }
    }
  }, [location.pathname]);

  // Check if we're in device context mode
  const inDeviceContextMode = isInDeviceContextMode(location.pathname);
  const currentDeviceId = extractDeviceIdFromPath(location.pathname);

  // Check if we're in customer context mode
  const inCustomerContextMode = isInCustomerContextMode(location.pathname);
  const currentCustomerId = extractCustomerIdFromPath(location.pathname);

  // Filter navigation items based on user role and context
  const getFilteredNavigationItems = () => {
    if (!role) return [];

    const allowedItemIds = ROLE_NAVIGATION_ITEMS[role] || [];

    // Get navigation items with appropriate context
    let navigationItems = [];
    if (inDeviceContextMode && currentDeviceId) {
      navigationItems = getNavigationItemsWithDeviceContext(currentDeviceId);
    } else if (inCustomerContextMode && currentCustomerId) {
      navigationItems = getNavigationItemsWithCustomerContext(currentCustomerId);
    } else {
      navigationItems = getNavigationItemsWithDeviceContext(undefined);
    }

    // Create a deep copy of navigation items to avoid mutating the original array
    const navigationItemsCopy = navigationItems.map((item) => ({
      ...item,
      children: item.children ? [...item.children] : undefined,
    }));

    return navigationItemsCopy.filter((item) => {
      // Check if the parent item is allowed
      if (allowedItemIds.includes(item.id)) {
        // If it has children, filter them based on context mode
        if (item.children) {
          if (item.id === 'devices') {
            // Only show device children when in device context mode
            if (inDeviceContextMode) {
              item.children = item.children.filter((child) => allowedItemIds.includes(child.id));
            } else {
              // Hide children when not in device context mode
              item.children = [];
            }
          } else if (item.id === 'customers') {
            // Only show customer children when in customer context mode
            if (inCustomerContextMode) {
              item.children = item.children.filter((child) => allowedItemIds.includes(child.id));
            } else {
              // Hide children when not in customer context mode
              item.children = [];
            }
          } else if (item.id === 'activityCenter') {
            // Always show Activity Center children when they are allowed
            item.children = item.children.filter((child) => allowedItemIds.includes(child.id));
          } else {
            item.children = item.children.filter((child) => allowedItemIds.includes(child.id));
          }
        }
        return true;
      }
      return false;
    });
  };

  const filteredNavigationItems = getFilteredNavigationItems();

  const handleParentClick = (item: any) => {
    // For Activity Center, just toggle expand/collapse without navigation
    if (item.id === 'activityCenter') {
      setExpandedItems((prev) => ({
        ...prev,
        activityCenter: !prev.activityCenter,
      }));
    }
  };

  const handleExitDeviceContext = () => {
    navigate('/devices');
  };

  const handleExitCustomerContext = () => {
    navigate('/customers');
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
    const isDevicesInContext = item.id === 'devices' && inDeviceContextMode;
    const isCustomersInContext = item.id === 'customers' && inCustomerContextMode;
    const isActivityCenter = item.id === 'activityCenter';
    const isExpanded = isActivityCenter ? expandedItems.activityCenter : true;

    const isLink = Boolean(item.path) && !isActivityCenter;

    // Determine if children should be shown
    const shouldShowChildren = hasChildren && (isActivityCenter ? isExpanded : true);

    return (
      <React.Fragment key={item.id}>
        <ListItem disablePadding>
          <ListItemButton
            {...(isLink
              ? ({
                  component: RouterLink,
                  to: item.path,
                } as any)
              : undefined)}
            selected={isActive}
            onClick={(e) => {
              // Preserve new-tab behavior (middle click / cmd+click / ctrl+click)
              if (isActivityCenter) {
                e.preventDefault();
                handleParentClick(item);
                return;
              }

              // Close temporary drawer only for a normal left click navigation.
              if (
                variant === 'temporary' &&
                e.button === 0 &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.shiftKey &&
                !e.altKey
              ) {
                onClose();
              }
            }}
            sx={{
              mx: 1,
              borderRadius: 1,
              justifyContent: collapsed ? 'center' : 'flex-start',
              px: collapsed ? 1 : isChild ? 3 : 0.5,
              ml: isChild ? 0 : 1,
              mr: isChild ? 0 : 1,
              '&.Mui-selected': {
                backgroundColor: 'rgba(255, 255, 255, 0.15)',

                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.25)',
                },
              },
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.25)',
              },
            }}
            title={collapsed ? t(item.label) : undefined}
          >
            <ListItemIcon
              sx={{
                color: isChild ? 'rgba(255, 255, 255, 0.8)' : 'white',
                minWidth: collapsed ? 'auto' : 40,
                justifyContent: 'center',
              }}
            >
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
            {/* Show close button for devices item when in device context mode */}
            {isDevicesInContext && !collapsed && (
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleExitDeviceContext();
                }}
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  ml: 1,
                  '&:hover': {
                    color: 'white',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  },
                }}
                title={t('common.exitDeviceMode')}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            )}
            {/* Show close button for customers item when in customer context mode */}
            {isCustomersInContext && !collapsed && (
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleExitCustomerContext();
                }}
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  ml: 1,
                  '&:hover': {
                    color: 'white',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  },
                }}
                title={t('common.exitCustomerMode')}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            )}
          </ListItemButton>
        </ListItem>

        {/* Show children only if item should be expanded */}
        {shouldShowChildren && (
          <List
            component="div"
            disablePadding
            sx={{
              mr: 1,
              ml: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 1,
            }}
          >
            {item.children.map((child: any) => renderNavigationItem(child, true))}
          </List>
        )}
      </React.Fragment>
    );
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <List sx={{ flexGrow: 1, pt: 1 }}>{filteredNavigationItems.map((item) => renderNavigationItem(item))}</List>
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
          backgroundColor: theme.palette.custom.main,
          borderRight: 'none',
          transition: 'width 0.3s ease-in-out',
          top: TOOLBAR_HEIGHT,
          height: `calc(100% - ${TOOLBAR_HEIGHT}px)`,
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};

export const Sidebar = memo(SidebarComponent);
Sidebar.displayName = `memo(${SidebarComponent.displayName})`;
