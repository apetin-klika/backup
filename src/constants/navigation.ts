import type { NavigationItem } from '../types/navigation';
import type { UserRole } from '../types/auth';

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'home',
    label: 'common.home',
    icon: 'Home',
    path: '/',
  },
  {
    id: 'tenants',
    label: 'common.tenants',
    icon: 'Business',
    path: '/tenants',
  },
  {
    id: 'customers',
    label: 'common.customers',
    icon: 'Contacts',
    path: '/customers',
  },
  {
    id: 'users',
    label: 'common.users',
    icon: 'People',
    path: '/users',
  },
  {
    id: 'devices',
    label: 'common.devices',
    icon: 'Sensors',
    path: '/devices',
    children: [
      {
        id: 'commands',
        label: 'common.commands',
        icon: 'Terminal',
        path: '/command',
      },
      {
        id: 'alarms',
        label: 'common.alarms',
        icon: 'Alarm',
        path: '/alarm',
      },
      {
        id: 'telemetry',
        label: 'common.telemetry',
        icon: 'Analytics',
        path: '/telemetry',
      },
    ],
  },
  {
    id: 'deviceProfiles',
    label: 'common.deviceProfiles',
    icon: 'DeviceHub',
    path: '/device-profiles',
  },
  {
    id: 'dashboards',
    label: 'common.dashboards',
    icon: 'Dashboard',
    path: '/dashboards',
  },
  {
    id: 'widgets',
    label: 'common.widgets',
    icon: 'Widgets',
    path: '/widgets',
  },
  {
    id: 'systemSettings',
    label: 'common.systemSettings',
    icon: 'Settings',
    path: '/system-settings',
  },
  {
    id: 'auditLogs',
    label: 'common.auditLogs',
    icon: 'History',
    path: '/audit-logs',
  },
];

// Function to get navigation items with device context
export const getNavigationItemsWithDeviceContext = (deviceId?: string): NavigationItem[] => {
  return NAVIGATION_ITEMS.map(item => {
    if (item.id === 'devices' && deviceId && item.children) {
      // In device context mode, update children paths to include deviceId
      return {
        ...item,
        children: item.children.map(child => ({
          ...child,
          path: `/devices/${deviceId}${child.path === '/command' ? '/commands' : child.path === '/alarm' ? '/alarms' : child.path === '/telemetry' ? '/telemetry' : child.path}`,
        })),
      };
    }
    return item;
  });
};

// Function to extract device ID from current path
export const extractDeviceIdFromPath = (pathname: string): string | null => {
  const deviceMatch = pathname.match(/^\/devices\/([^/]+)\/(commands|alarms|telemetry)$/);
  return deviceMatch ? deviceMatch[1] : null;
};

// Function to check if we're in device context mode
export const isInDeviceContextMode = (pathname: string): boolean => {
  return /^\/devices\/[^/]+\/(commands|alarms|telemetry)$/.test(pathname);
};

// Role-based navigation mapping
export const ROLE_NAVIGATION_ITEMS: Record<UserRole, string[]> = {
  SYS_ADMIN: ['home', 'tenants', 'users', 'widgets', 'systemSettings'],
  TENANT_ADMIN: ['home', 'customers', 'users', 'dashboards', 'devices', 'deviceProfiles', 'commands', 'alarms', 'telemetry', 'auditLogs'],
  CUSTOMER_USER: ['home', 'dashboards', 'devices', 'commands', 'alarms', 'telemetry'],
};

export const DRAWER_WIDTH = 280;
export const DRAWER_COLLAPSED_WIDTH = 72;
