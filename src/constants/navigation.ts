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
    children: [
      {
        id: 'customerAlarms',
        label: 'common.alarms',
        icon: 'Notifications',
        path: '/alarms',
      },
    ],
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
        icon: 'Notifications',
        path: '/alarm',
      },
      {
        id: 'telemetry',
        label: 'common.telemetry',
        icon: 'Analytics',
        path: '/telemetry',
      },
      {
        id: 'attributes',
        label: 'common.attributes',
        icon: 'Settings',
        path: '/attributes',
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
    id: 'activityCenter',
    label: 'common.activityCenter',
    icon: 'Alarm',
    path: '#', // No actual path, just a toggle for children
    children: [
      {
        id: 'alertSettings',
        label: 'common.alertSettings',
        icon: 'EditNotifications',
        path: '/alert-settings',
      },
      {
        id: 'exports',
        label: 'common.exports',
        icon: 'Analytics',
        path: '/exports',
      },
    ],
  },
  {
    id: 'dashboards',
    label: 'common.dashboards',
    icon: 'Dashboard',
    path: '/dashboards',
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
        children: item.children.map(child => {
          // Map the base paths to their full device context paths
          let fullPath = child.path;
          if (child.path === '/command') {
            fullPath = '/commands';
          } else if (child.path === '/alarm') {
            fullPath = '/alarms';
          }
          // All other paths (telemetry, attributes, alert-settings) stay as-is
          
          return {
            ...child,
            path: `/devices/${deviceId}${fullPath}`,
          };
        }),
      };
    }
    return item;
  });
};

// Function to get navigation items with customer context
export const getNavigationItemsWithCustomerContext = (customerId?: string): NavigationItem[] => {
  return NAVIGATION_ITEMS.map(item => {
    if (item.id === 'customers' && customerId && item.children) {
      // In customer context mode, update children paths to include customerId
      return {
        ...item,
        children: item.children.map(child => ({
          ...child,
          path: `/customers/${customerId}${child.path}`,
        })),
      };
    }
    return item;
  });
};

// Function to get navigation items with context (device or customer)
export const getNavigationItemsWithContext = (deviceId?: string, customerId?: string): NavigationItem[] => {
  let items = NAVIGATION_ITEMS;
  
  if (deviceId) {
    items = getNavigationItemsWithDeviceContext(deviceId);
  }
  
  if (customerId) {
    items = getNavigationItemsWithCustomerContext(customerId);
  }
  
  return items;
};

// Function to extract device ID from current path
export const extractDeviceIdFromPath = (pathname: string): string | null => {
  const deviceMatch = pathname.match(/^\/devices\/([^/]+)\/(commands|alarms|telemetry|attributes)$/);
  return deviceMatch ? deviceMatch[1] : null;
};

// Function to extract customer ID from current path
export const extractCustomerIdFromPath = (pathname: string): string | null => {
  const customerMatch = pathname.match(/^\/customers\/([^/]+)\/(alarms)$/);
  return customerMatch ? customerMatch[1] : null;
};

// Function to check if we're in device context mode
export const isInDeviceContextMode = (pathname: string): boolean => {
  return /^\/devices\/[^/]+\/(commands|alarms|telemetry|attributes)$/.test(pathname);
};

// Function to check if we're in customer context mode
export const isInCustomerContextMode = (pathname: string): boolean => {
  return /^\/customers\/[^/]+\/(alarms)$/.test(pathname);
};

// Role-based navigation mapping
export const ROLE_NAVIGATION_ITEMS: Record<UserRole, string[]> = {
  SYS_ADMIN: ['home', 'tenants', 'users', 'systemSettings'],
  TENANT_ADMIN: ['home', 'customers', 'customerAlarms', 'users', 'dashboards', 'devices', 'deviceProfiles', 'commands', 'alarms', 'telemetry', 'attributes', 'activityCenter', 'alertSettings', 'exports', 'auditLogs'],
  CUSTOMER_MANAGER: ['home', 'dashboards', 'devices', 'commands', 'alarms', 'telemetry', 'attributes', 'activityCenter', 'alertSettings', 'exports', 'users'],
  CUSTOMER_USER: ['home', 'dashboards', 'devices', 'commands', 'alarms', 'telemetry', 'attributes', 'activityCenter', 'exports'],
};

export const DRAWER_WIDTH = 280;
export const DRAWER_COLLAPSED_WIDTH = 72;
