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
} from '@mui/material';
import {
  Menu as MenuIcon,
  Search as SearchIcon,
  AccountCircle as AccountCircleIcon,
  Home as HomeIcon,
  KeyboardDoubleArrowLeft as KeyboardDoubleArrowLeftIcon,
  KeyboardDoubleArrowRight as KeyboardDoubleArrowRightIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useLocation, Link as RouterLink } from 'react-router-dom';
import { ProfileModal } from '../profile/ProfileModal';
import { useAuth } from '../../hooks/useAuth';
import { useBreakpoints } from '../../hooks/useBreakpoints';
import type { BreadcrumbItem } from '../../types/navigation';
import { NAVIGATION_ITEMS, DRAWER_WIDTH, DRAWER_COLLAPSED_WIDTH } from '../../constants/navigation';
import { useBreadcrumb } from '../../contexts/BreadcrumbContext';

interface TopBarProps {
  onMenuClick: () => void;
  drawerOpen: boolean;
  drawerCollapsed?: boolean;
}

const TopBarComponent: React.FC<TopBarProps> = ({ onMenuClick, drawerOpen, drawerCollapsed = false }) => {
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
        // Check if this segment is an entity ID that we have name information for
        const entity = entities.find((e) => e.id === segment);
        const label = entity ? entity.name : segment.charAt(0).toUpperCase() + segment.slice(1);

        breadcrumbs.push({
          label,
          path: currentPath,
        });
      }
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();

  // Calculate effective drawer width for AppBar positioning
  const getEffectiveDrawerWidth = () => {
    if (isMobile || !drawerOpen) return 0;
    return drawerCollapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH;
  };

  const effectiveDrawerWidth = getEffectiveDrawerWidth();

  return (
    <AppBar
      position="fixed"
      elevation={1}
      sx={{
        width: `calc(100% - ${effectiveDrawerWidth}px)`,
        ml: `${effectiveDrawerWidth}px`,
        transition: theme.transitions.create(['width', 'margin'], {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.leavingScreen,
        }),
        backgroundColor: 'white',
        color: '#333',
        boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
      }}
    >
      <Toolbar sx={{ display: 'flex', alignItems: 'center', gap: 0 }}>
        {(isMobile || !drawerOpen) && (
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={onMenuClick}
            edge="start"
            sx={{ mr: 2, flexShrink: 0 }}
          >
            <MenuIcon />
          </IconButton>
        )}

        {/* Collapse/Expand button for desktop */}
        {!isMobile && drawerOpen && (
          <IconButton
            color="inherit"
            aria-label={drawerCollapsed ? 'expand sidebar' : 'collapse sidebar'}
            onClick={onMenuClick}
            edge="start"
            sx={{ mr: 2, flexShrink: 0 }}
          >
            {drawerCollapsed ? <KeyboardDoubleArrowRightIcon /> : <KeyboardDoubleArrowLeftIcon />}
          </IconButton>
        )}

        {/* Breadcrumbs */}
        <Box
          sx={{
            flex: '1 1 0%',
            display: 'flex',
            alignItems: 'center',
            minWidth: 0,
            overflow: 'hidden',
            mr: 2,
          }}
        >
          <Breadcrumbs
            aria-label="breadcrumb"
            sx={{
              color: '#666',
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
                    color="text.primary"
                    sx={{
                      fontWeight: 500,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      width: '100%',
                    }}
                  >
                    {breadcrumb.label}
                  </Typography>
                );
              }

              return (
                <Link
                  key={breadcrumb.label}
                  component={RouterLink}
                  to={breadcrumb.path || '/'}
                  underline="hover"
                  color="inherit"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap',
                    '&:hover': { color: theme.palette.primary.main },
                  }}
                >
                  {isFirst && <HomeIcon sx={{ mr: 0.5, fontSize: 18 }} />}
                  {breadcrumb.label}
                </Link>
              );
            })}
          </Breadcrumbs>
        </Box>

        {/* Right side actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <IconButton color="inherit" aria-label="search" sx={{ '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' } }}>
            <SearchIcon />
          </IconButton>

          <IconButton
            color="inherit"
            onClick={handleMenuOpen}
            aria-label="account menu"
            sx={{ '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' } }}
          >
            <AccountCircleIcon />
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
