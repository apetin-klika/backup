import { useTranslation } from 'react-i18next';
import type { ColumnDefinition } from './types';
import type { Customer } from '../../../types/customer';
import type { Device } from '../../../types/device';
import type { User } from '../../../types/user';
import type { Tenant } from '../../../types/tenant';
import type { DeviceProfile } from '../../../types/deviceProfile';
import type { AuditLog } from '../../../types/auditLog';
import type { DeviceCommand } from '../../../types/deviceCommand';
import type { Alarm } from '../../../types/alarm';
import type { DeviceSnapshot, DeviceWithSchedule } from '../../devices/map/utils';
import type { Dashboard, Site } from '../../../types';
import type { ExportJob } from '../../../store/api/exportJobApi';

/**
 * Hook that provides column label functions for different entity types.
 * Centralizes the translation logic for table headers.
 */
export function useTableColumnLabels() {
  const { t } = useTranslation();

  /**
   * Get label for customer table columns
   */
  const getCustomerColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'title':
        return t('pages.customers.customerTitle');
      case 'email':
        return t('pages.customers.email');
      case 'phone':
        return t('pages.customers.phone');
      case 'city':
        return t('pages.customers.city');
      case 'country':
        return t('pages.customers.country');
      case 'address':
        return t('pages.customers.address');
      case 'createdTime':
        return t('pages.customers.createdTime');
      default:
        return columnId;
    }
  };

  /**
   * Get label for user table columns
   */
  const getUserColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'firstName':
        return t('pages.users.table.firstName');
      case 'lastName':
        return t('pages.users.table.lastName');
      case 'email':
        return t('pages.users.table.email');
      case 'role':
        return t('pages.users.table.role');
      case 'customer':
        return t('pages.users.table.customer');
      case 'tenant':
        return t('pages.users.table.tenant');
      case 'phone':
        return t('pages.users.table.phone');
      case 'createdTime':
        return t('common.createdTime');
      default:
        return columnId;
    }
  };

  /**
   * Get label for device table columns
   */
  const getDeviceColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'name':
        return t('pages.devices.name');
      case 'label':
        return t('pages.devices.label');
      case 'visibility':
        return t('common.visibility');
      case 'additionalInfo':
        return t('pages.devices.additionalInfo');
      case 'type':
        return t('pages.devices.type');
      case 'deviceProfile':
        return t('pages.devices.profile');
      case 'customer':
        return t('pages.devices.customer');
      case 'createdTime':
        return t('pages.devices.createdTime');
      case 'updatedTime':
        return t('pages.devices.lastUpdated');
      default:
        return columnId;
    }
  };

  /**
   * Get label for tenant table columns
   */
  const getTenantColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'title':
        return t('pages.tenants.title_field');
      case 'name':
        return t('pages.tenants.name');
      case 'email':
        return t('pages.tenants.email');
      case 'address':
        return t('pages.tenants.address');
      case 'phone':
        return t('pages.tenants.phone');
      case 'city':
        return t('pages.tenants.city');
      case 'state':
        return t('pages.tenants.state');
      case 'country':
        return t('pages.tenants.country');
      case 'createdTime':
        return t('pages.tenants.createdTime');
      default:
        return columnId;
    }
  };

  /**
   * Get label for device profile table columns
   */
  const getDeviceProfileColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'name':
        return t('pages.deviceProfiles.name');
      case 'description':
        return t('pages.deviceProfiles.description');
      case 'isDefault':
        return t('pages.deviceProfiles.isDefault');
      case 'createdTime':
        return t('pages.deviceProfiles.createdTime');
      default:
        return columnId;
    }
  };

  /**
   * Get label for audit log table columns
   */
  const getAuditLogColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'createdTime':
        return t('pages.auditLogs.timestamp');
      case 'entityType':
        return t('pages.auditLogs.entityType');
      case 'entityName':
        return t('pages.auditLogs.entityName');
      case 'userName':
        return t('pages.auditLogs.user');
      case 'actionType':
        return t('pages.auditLogs.actionType');
      case 'actionStatus':
        return t('pages.auditLogs.actionStatus');
      default:
        return columnId;
    }
  };

  /**
   * Get label for device command table columns
   */
  const getDeviceCommandColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'createdTime':
        return t('pages.deviceCommands.timestamp');
      case 'type':
        return t('pages.deviceCommands.type');
      case 'command':
        return t('pages.deviceCommands.command');
      case 'issuer':
        return t('pages.deviceCommands.issuer');
      case 'status':
        return t('pages.deviceCommands.status');
      default:
        return columnId;
    }
  };

  /**
   * Get label for command log table columns (network-level)
   */
  const getCommandLogColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'createdTime':
        return t('pages.commandLog.timestamp');
      case 'deviceName':
        return t('pages.commandLog.deviceName');
      case 'deviceLabel':
        return t('pages.commandLog.deviceLabel');
      case 'deviceType':
        return t('pages.commandLog.deviceType');
      case 'command':
        return t('pages.commandLog.command');
      case 'issuer':
        return t('pages.commandLog.issuer');
      case 'customerName':
        return t('pages.commandLog.customer');
      default:
        return columnId;
    }
  };

  const getDashboardColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'title':
        return t('pages.dashboards.dashboardTitle');
      case 'deviceType':
        return t('pages.devices.type');
      case 'deviceProfile':
        return t('pages.devices.profile');
      case 'customer':
        return t('pages.devices.customer');
      case 'createdTime':
        return t('common.createdTime');
      case 'updatedTime':
        return t('common.updatedTime');
      default:
        return columnId;
    }
  };

  const getDeviceSnapshotsColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'name':
        return t('pages.devices.label');
      case 'deviceName':
        return t('pages.devices.name');
      case 'location':
        return '';
      case 'camera':
        return t('pages.dashboards.hasCamera');
      case 'timestamp':
        return t('pages.dashboards.lastTelemetry');
      case 'type':
        return t('pages.devices.type');
      case 'status':
        return t('common.status');
      case 'dashboards':
        return '';
      case 'view-action':
        return '';
      default:
        return columnId;
    }
  };

  /**
   * Get label for device latest telemetry table columns
   */
  const getDeviceLatestTelemetryColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'formattedTimestamp':
        return t('pages.deviceTelemetry.timestamp');
      case 'key':
        return t('pages.deviceTelemetry.key');
      case 'value':
        return t('pages.deviceTelemetry.value');
      default:
        return columnId;
    }
  };

  /**
   * Get label for device attributes table columns
   */
  const getDeviceAttributesColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'formattedTimestamp':
        return t('pages.deviceAttributes.timestamp');
      case 'key':
        return t('pages.deviceAttributes.key');
      case 'value':
        return t('pages.deviceAttributes.value');
      default:
        return columnId;
    }
  };

  /**
   * Get label for alarm table columns
   */
  const getAlarmColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'createdTime':
        return t('pages.deviceAlarms.timestamp');
      case 'startTs':
        return t('pages.deviceAlarms.startTime');
      case 'endTs':
        return t('pages.deviceAlarms.endTime');
      case 'ackTs':
        return t('pages.deviceAlarms.ackTime');
      case 'type':
        return t('pages.deviceAlarms.alarm');
      case 'originator':
        return t('pages.deviceAlarms.name');
      case 'severity':
        return t('pages.deviceAlarms.severity');
      case 'status':
        return t('pages.deviceAlarms.status');
      case 'acknowledged':
        return t('pages.deviceAlarms.acknowledged');
      case 'cleared':
        return t('pages.deviceAlarms.cleared');
      case 'label':
        return t('pages.deviceAlarms.label');
      case 'deviceType':
        return t('pages.deviceAlarms.deviceType');
      default:
        return columnId;
    }
  };

  const getDeviceImageScheduleColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'name':
        return t('pages.dashboards.deviceImageSchedules.name');
      case 'imei':
        return t('pages.dashboards.deviceImageSchedules.imei');
      case 'nodeId':
        return t('pages.dashboards.deviceImageSchedules.nodeId');
      case 'imgHoldEnable':
        return t('pages.dashboards.deviceImageSchedules.imgHoldEnable');
      case 'imgHoldStart':
        return t('pages.dashboards.deviceImageSchedules.imgHoldStart');
      case 'imgHoldEnd':
        return t('pages.dashboards.deviceImageSchedules.imgHoldEnd');
      case 'scheduleEnabled':
        return t('pages.dashboards.deviceImageSchedules.scheduleEnabled');
      case 'currentDays':
        return t('pages.dashboards.deviceImageSchedules.currentDays');
      case 'currentTime':
        return t('pages.dashboards.deviceImageSchedules.currentTime');
      case 'enable':
        return t('pages.dashboards.deviceImageSchedules.enable');
      case 'scheduleInput':
        return t('pages.dashboards.deviceImageSchedules.schedule');
      case 'clearSchedule':
        return t('pages.dashboards.deviceImageSchedules.clearSchedule');
      default:
        return columnId;
    }
  };

  /**
   * Get label for export job table columns
   */
  const getExportJobColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'status':
        return t('pages.exports.table.status');
      case 'deviceCount':
        return t('pages.exports.table.deviceCount');
      case 'dateRange':
        return t('pages.exports.table.dateRange');
      case 'createdAt':
        return t('pages.exports.table.createdAt');
      case 'completedAt':
        return t('pages.exports.table.completedAt');
      case 'download':
        return t('pages.exports.table.download');
      default:
        return columnId;
    }
  };

  /**
   * Get label for site table columns
   */
  const getSiteColumnLabel = (columnId: string): string => {
    switch (columnId) {
      case 'name':
        return t('pages.sites.name');
      case 'customer':
        return t('pages.sites.customer');
      case 'latitude':
        return t('pages.sites.latitude');
      case 'longitude':
        return t('pages.sites.longitude');
      case 'notes':
        return t('pages.sites.notes');
      case 'createdTime':
        return t('pages.sites.createdTime');
      default:
        return columnId;
    }
  };

  return {
    getCustomerColumnLabel,
    getUserColumnLabel,
    getDeviceColumnLabel,
    getTenantColumnLabel,
    getDeviceProfileColumnLabel,
    getAuditLogColumnLabel,
    getDeviceCommandColumnLabel,
    getCommandLogColumnLabel,
    getDashboardColumnLabel,
    getDeviceSnapshotsColumnLabel,
    getDeviceLatestTelemetryColumnLabel,
    getDeviceAttributesColumnLabel,
    getAlarmColumnLabel,
    getDeviceImageScheduleColumnLabel,
    getExportJobColumnLabel,
    getSiteColumnLabel,
  };
}

/**
 * Predefined column configurations for different entity types
 */

// Customer table columns
export const customerColumns: ColumnDefinition<Customer>[] = [
  { id: 'title', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  {
    id: 'phone',
    numeric: false,
    disablePadding: false,
    cellStyle: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  },
  { id: 'city', numeric: false, disablePadding: false },
  { id: 'country', numeric: false, disablePadding: false },
  { id: 'address', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
];

// User table columns
export const userColumns: ColumnDefinition<User>[] = [
  { id: 'firstName', numeric: false, disablePadding: false },
  { id: 'lastName', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  { id: 'role', numeric: false, disablePadding: false },
  { id: 'customer', numeric: false, disablePadding: false },
  {
    id: 'phone',
    numeric: false,
    disablePadding: false,
    cellStyle: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  },
  { id: 'createdTime', numeric: false, disablePadding: false },
];

export const userForSysAdminColumns: ColumnDefinition<User>[] = [
  { id: 'firstName', numeric: false, disablePadding: false },
  { id: 'lastName', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  { id: 'role', numeric: false, disablePadding: false },
  { id: 'tenant', numeric: false, disablePadding: false },
  {
    id: 'phone',
    numeric: false,
    disablePadding: false,
    cellStyle: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  },
  { id: 'createdTime', numeric: false, disablePadding: false },
];

// Device table columns
export const deviceColumns: ColumnDefinition<Device>[] = [
  { id: 'name', numeric: false, disablePadding: false, sortable: true },
  { id: 'label', numeric: false, disablePadding: false },
  { id: 'visibility', numeric: false, disablePadding: false },
  { id: 'additionalInfo', numeric: false, disablePadding: false },
  { id: 'type', numeric: false, disablePadding: false },
  { id: 'deviceProfile', numeric: false, disablePadding: false },
  { id: 'customer', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false, sortable: true },
  { id: 'updatedTime', numeric: false, disablePadding: false },
];

// Tenant table columns
export const tenantColumns: ColumnDefinition<Tenant>[] = [
  { id: 'title', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  {
    id: 'phone',
    numeric: false,
    disablePadding: false,
    cellStyle: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  },
  { id: 'address', numeric: false, disablePadding: false },
  { id: 'city', numeric: false, disablePadding: false },
  { id: 'state', numeric: false, disablePadding: false },
  { id: 'country', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
];

export const deviceTelemetryColumns: ColumnDefinition<DeviceSnapshot>[] = [
  { id: 'name', numeric: false, disablePadding: false },
  { id: 'deviceName', numeric: false, disablePadding: false },
  { id: 'location', numeric: false, disablePadding: false },
  { id: 'type', numeric: false, disablePadding: false },
  { id: 'status', numeric: false, disablePadding: false },
  { id: 'timestamp', numeric: false, disablePadding: false, cellStyle: { minWidth: '170px' } },
];

export const deviceProfileColumns: ColumnDefinition<DeviceProfile>[] = [
  { id: 'name', numeric: false, disablePadding: false },
  { id: 'description', numeric: false, disablePadding: false },
  { id: 'isDefault', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
];

export const dashboardColumns: ColumnDefinition<Dashboard>[] = [
  { id: 'title', numeric: false, disablePadding: false },
  { id: 'customer', numeric: false, disablePadding: false },
  { id: 'deviceType', numeric: false, disablePadding: false },
  { id: 'deviceProfile', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
  { id: 'updatedTime', numeric: false, disablePadding: false },
];

export const auditLogColumns: ColumnDefinition<AuditLog>[] = [
  { id: 'createdTime', numeric: false, disablePadding: false },
  { id: 'entityType', numeric: false, disablePadding: false },
  { id: 'entityName', numeric: false, disablePadding: false },
  { id: 'userName', numeric: false, disablePadding: false },
  { id: 'actionType', numeric: false, disablePadding: false },
  { id: 'actionStatus', numeric: false, disablePadding: false },
];

export const deviceCommandColumns: ColumnDefinition<DeviceCommand>[] = [
  { id: 'createdTime', numeric: false, disablePadding: false },
  { id: 'type', numeric: false, disablePadding: false },
  { id: 'command', numeric: false, disablePadding: false, cellStyle: { minWidth: '300px' } },
  { id: 'issuer', numeric: false, disablePadding: false },
];

// Command Log columns (network-level, includes device info)
export const commandLogColumns: ColumnDefinition<DeviceCommand>[] = [
  { id: 'createdTime', numeric: false, disablePadding: false },
  { id: 'deviceName' as keyof DeviceCommand, numeric: false, disablePadding: false },
  { id: 'deviceLabel' as keyof DeviceCommand, numeric: false, disablePadding: false },
  { id: 'deviceType' as keyof DeviceCommand, numeric: false, disablePadding: false },
  { id: 'command', numeric: false, disablePadding: false, cellStyle: { minWidth: '300px' } },
  { id: 'issuer', numeric: false, disablePadding: false },
];

export const deviceImageScheduleColumns: ColumnDefinition<DeviceWithSchedule>[] = [
  { id: 'name', numeric: false, disablePadding: false },
  { id: 'imei', numeric: false, disablePadding: false },
  { id: 'nodeId', numeric: false, disablePadding: false },
  { id: 'imgHoldEnable', numeric: false, disablePadding: false, label: '' },
  { id: 'imgHoldStart', numeric: false, disablePadding: false, label: '' },
  { id: 'imgHoldEnd', numeric: false, disablePadding: false, label: '' },
  { id: 'scheduleEnabled', numeric: false, disablePadding: false, label: '' },
  { id: 'scheduleInput', numeric: false, disablePadding: false, label: '' },
];

// Device Latest Telemetry Table Row Interface
export interface TelemetryTableRow {
  key: string;
  value: string | number | boolean | object | null;
  timestamp: number;
  formattedTimestamp: string;
}

// Device Attributes Table Row Interface
export interface AttributeTableRow {
  key: string;
  value: string | number | boolean | object | null;
  timestamp: number;
  formattedTimestamp: string;
}

// Device latest telemetry table columns
export const deviceLatestTelemetryColumns: ColumnDefinition<TelemetryTableRow>[] = [
  {
    id: 'formattedTimestamp',
    numeric: false,
    disablePadding: false,
    cellStyle: {
      width: '1%',
      whiteSpace: 'nowrap',
    },
  },
  {
    id: 'key',
    numeric: false,
    disablePadding: false,
    cellStyle: {
      width: '1%',
      whiteSpace: 'nowrap',
    },
  },
  { id: 'value', numeric: false, disablePadding: false },
];

// Device attributes table columns
export const deviceAttributesColumns: ColumnDefinition<AttributeTableRow>[] = [
  {
    id: 'formattedTimestamp',
    numeric: false,
    disablePadding: false,
    cellStyle: {
      width: '1%',
      whiteSpace: 'nowrap',
    },
  },
  {
    id: 'key',
    numeric: false,
    disablePadding: false,
    cellStyle: {
      width: '1%',
      whiteSpace: 'nowrap',
    },
  },
  { id: 'value', numeric: false, disablePadding: false },
];

export const alarmColumns: ColumnDefinition<Alarm>[] = [
  { id: 'createdTime', numeric: false, disablePadding: false },
  { id: 'type', numeric: false, disablePadding: false },
  { id: 'originator', numeric: false, disablePadding: false },
  { id: 'label', numeric: false, disablePadding: false },
  { id: 'deviceType', numeric: false, disablePadding: false },
  { id: 'severity', numeric: false, disablePadding: false },
  { id: 'status', numeric: false, disablePadding: false },
  { id: 'startTs', numeric: false, disablePadding: false },
  { id: 'endTs', numeric: false, disablePadding: false },
];

export const exportJobColumns: ColumnDefinition<ExportJob>[] = [
  { id: 'status', numeric: false, disablePadding: false },
  { id: 'deviceCount', numeric: false, disablePadding: false },
  { id: 'dateRange', numeric: false, disablePadding: false },
  { id: 'createdAt', numeric: false, disablePadding: false },
  { id: 'completedAt', numeric: false, disablePadding: false },
  { id: 'download', numeric: false, disablePadding: false, label: '' },
];

// Site table columns
export const siteColumns: ColumnDefinition<Site>[] = [
  { id: 'name', numeric: false, disablePadding: false },
  { id: 'customer', numeric: false, disablePadding: false },
  { id: 'latitude', numeric: true, disablePadding: false },
  { id: 'longitude', numeric: true, disablePadding: false },
  { id: 'notes', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
];
