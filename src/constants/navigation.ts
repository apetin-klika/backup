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
        id: 'deviceProfile',
        label: 'common.deviceProfile',
        icon: 'DeviceHub',
        path: '/device-profile',
      },
      {
        id: 'command',
        label: 'common.command',
        icon: 'Terminal',
        path: '/command',
      },
      {
        id: 'alarm',
        label: 'common.alarm',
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

// Role-based navigation mapping
export const ROLE_NAVIGATION_ITEMS: Record<UserRole, string[]> = {
  SYS_ADMIN: ['home', 'tenants', 'users', 'widgets', 'systemSettings'],
  TENANT_ADMIN: ['home', 'customers', 'users', 'dashboards', 'devices', 'deviceProfile', 'command', 'alarm', 'telemetry'],
  CUSTOMER_USER: ['home', 'dashboards', 'devices', 'deviceProfile', 'command', 'alarm', 'telemetry'],
};

export const DRAWER_WIDTH = 280;
export const DRAWER_COLLAPSED_WIDTH = 72;
