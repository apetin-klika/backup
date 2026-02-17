import React, { memo, useState } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Box,
  Menu,
  MenuItem,
  Typography,
  Breadcrumbs,
  Link,
  useTheme,
  SvgIcon,
} from '@mui/material';
import type { SvgIconProps } from '@mui/material';
import { Menu as MenuIcon, Home as HomeIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useLocation, Link as RouterLink } from 'react-router-dom';
import { ProfileModal } from '../profile/ProfileModal';
import { UserAvatar } from '../common/UserAvatar';
import { Logo } from '../common/Logo';
import { useAuth } from '../../hooks/useAuth';
import { useBreakpoints } from '../../hooks/useBreakpoints';
import type { BreadcrumbItem } from '../../types/navigation';
import { NAVIGATION_ITEMS } from '../../utils/navigationUtils';
import { useBreadcrumb } from '../../contexts/BreadcrumbContext';

// Custom dock icons - outlined style with directional arrows
const DockLeftIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} viewBox="0 0 24 24">
    {/* Outer rectangle */}
    <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    {/* Sidebar divider */}
    <line x1="9" y1="3" x2="9" y2="21" stroke="currentColor" strokeWidth="1.5" />
    {/* Left arrow */}
    <path
      d="M16 8L12 12L16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

const DockRightIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} viewBox="0 0 24 24">
    {/* Outer rectangle */}
    <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    {/* Sidebar divider */}
    <line x1="9" y1="3" x2="9" y2="21" stroke="currentColor" strokeWidth="1.5" />
    {/* Right arrow */}
    <path
      d="M12 8L16 12L12 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

interface TopBarProps {
  onMenuClick: () => void;
  drawerCollapsed?: boolean;
}

const TopBarComponent: React.FC<TopBarProps> = ({ onMenuClick, drawerCollapsed = false }) => {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const location = useLocation();
  const theme = useTheme();
  const { isMobile } = useBreakpoints();
  const breadcrumbContext = useBreadcrumb();
  const entities = breadcrumbContext?.entities || [];
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleProfile = () => {
    setProfileModalOpen(true);
    handleMenuClose();
  };

  const handleProfileModalClose = () => {
    setProfileModalOpen(false);
  };

  const handleLogout = () => {
    logout().catch((error) => {
      console.error('Logout error:', error);
    });
    handleMenuClose();
  };

  // UUID v7 regex pattern - matches format like 01994ca7-9839-770e-ade4-2502de9ca225
  const UUID_V7_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  // Valid route patterns from AppRouter
  const VALID_ROUTE_PATTERNS = [
    '/',
    '/tenants',
    '/customers',
    '/devices',
    '/devices/:deviceId/commands',
    '/device-profiles',
    '/users',
    '/dashboards',
    '/dashboards/:id',
    '/dashboards/:id/devices/:deviceId',
    '/audit-logs',
  ];

  // Function to check if a path matches any valid route pattern
  const isValidRoute = (path: string): boolean => {
    return VALID_ROUTE_PATTERNS.some((pattern) => {
      // Convert pattern to regex, replacing :param with [^/]+
      const regexPattern = pattern.replace(/:[^/]+/g, '[^/]+');
      const regex = new RegExp(`^${regexPattern}$`);
      return regex.test(path);
    });
  };

  const addSearchParamsToPath = (path: string, params?: Record<string, string>): string => {
    if (!params) return path;

    const paramsString = Object.entries(params)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    return path + '?' + paramsString;
  };

  // Generate breadcrumbs based on current path
  const generateBreadcrumbs = (): BreadcrumbItem[] => {
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [{ label: t('common.home'), path: '/' }];

    pathSegments.forEach((segment, index) => {
      const currentPath = `/${pathSegments.slice(0, index + 1).join('/')}`;
      const navItem = NAVIGATION_ITEMS.find((item) => item.path === currentPath);

      if (navItem) {
        breadcrumbs.push({
          label: t(navItem.label),
          path: currentPath,
        });
      } else {
        // Check if this segment matches UUID v7 pattern
        if (UUID_V7_REGEX.test(segment)) {
          // Find the entity in context
          const entity = entities.find((e) => e.id === segment);

          if (entity) {
            // Use the entity name from context
            breadcrumbs.push({
              label: entity.name,
              path: isValidRoute(currentPath) ? addSearchParamsToPath(currentPath, entity.params) : undefined,
            });
          } else {
            // Fallback: just show the full entityId
            breadcrumbs.push({
              label: segment,
              path: isValidRoute(currentPath) ? currentPath : undefined,
            });
          }
        } else {
          // Regular segment - check if it's an entity in context or just capitalize
          const entity = entities.find((e) => e.id === segment);
          const label = entity ? entity.name : segment.charAt(0).toUpperCase() + segment.slice(1);

          breadcrumbs.push({
            label,
            path: isValidRoute(currentPath) ? addSearchParamsToPath(currentPath, entity?.params) : undefined,
          });
        }
      }
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();

  return (
    <AppBar
      position="fixed"
      elevation={1}
      sx={{
        width: '100%',
        zIndex: (theme) => theme.zIndex.drawer + 1,
        backgroundColor: theme.palette.custom.main,
        color: theme.palette.custom.contrastText,
        boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
      }}
    >
      <Toolbar
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0,
          minHeight: '56px !important',
          height: 56,
          '@media (min-width:600px)': {
            minHeight: '56px !important',
          },
        }}
      >
        {/* Sidebar toggle button */}
        <IconButton
          color="inherit"
          aria-label={drawerCollapsed ? 'expand sidebar' : 'collapse sidebar'}
          onClick={onMenuClick}
          edge="start"
          sx={{ flexShrink: 0 }}
        >
          {isMobile ? <MenuIcon /> : drawerCollapsed ? <DockRightIcon /> : <DockLeftIcon />}
        </IconButton>

        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0, mx: 2 }}>
          <Logo background={false} />
        </Box>

        {/* Breadcrumbs */}
        {/* Hide in Mobile view */}
        <Box
          sx={{
            flex: '1 1 0%',
            display: 'flex',
            alignItems: 'center',
            minWidth: 0,
            overflow: 'hidden',
            ml: 8,
            mr: 2,
          }}
        >
          {!isMobile && (
            <Breadcrumbs
              aria-label="breadcrumb"
              sx={{
                color: theme.palette.custom.contrastText,
                width: '100%',
                '& .MuiBreadcrumbs-ol': {
                  flexWrap: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                },
                '& .MuiBreadcrumbs-li:not(:last-child)': {
                  flexShrink: 0,
                },
                '& .MuiBreadcrumbs-li:last-child': {
                  overflow: 'hidden',
                  minWidth: 0,
                  flex: '1 1 0%',
                },
              }}
            >
              {breadcrumbs.map((breadcrumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                const isFirst = index === 0;

                if (isLast) {
                  return (
                    <Typography
                      key={breadcrumb.label}
                      sx={{
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        width: '100%',
                        color: theme.palette.custom.contrastText,
                      }}
                    >
                      {breadcrumb.label}
                    </Typography>
                  );
                }

                return (
                  <Link
                    key={breadcrumb.label}
                    component={breadcrumb.path ? RouterLink : 'span'}
                    to={breadcrumb.path || '/'}
                    underline={breadcrumb.path ? 'hover' : 'none'}
                    color="inherit"
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      whiteSpace: 'nowrap',
                      cursor: breadcrumb.path ? 'pointer' : 'default',
                      '&:hover': breadcrumb.path ? { color: theme.palette.custom.contrastText } : {},
                    }}
                  >
                    {isFirst && <HomeIcon sx={{ mr: 0.5, fontSize: 18 }} />}
                    {breadcrumb.label}
                  </Link>
                );
              })}
            </Breadcrumbs>
          )}
        </Box>

        {/* Right side actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <IconButton
            color="inherit"
            onClick={handleMenuOpen}
            aria-label="account menu"
            sx={{
              '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' },
              p: 0.5,
            }}
          >
            <UserAvatar />
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
          >
            <MenuItem onClick={handleProfile}>{t('common.profile')}</MenuItem>
            <MenuItem onClick={handleLogout}>{t('common.logout')}</MenuItem>
          </Menu>
        </Box>
      </Toolbar>

      <ProfileModal open={profileModalOpen} onClose={handleProfileModalClose} />
    </AppBar>
  );
};

export const TopBar = memo(TopBarComponent);
TopBar.displayName = `memo(${TopBarComponent.displayName})`;
