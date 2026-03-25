import React from 'react';
import { Box, Typography, Chip, IconButton, Checkbox, Tooltip, Link } from '@mui/material';
import { Download as DownloadIcon, MyLocation as LocationIcon } from '@mui/icons-material';
import type { ColumnDefinition } from './types';
import type { Device } from '../../../types/device';
import type { Customer } from '../../../types/customer';
import type { User } from '../../../types/user';
import type { Tenant } from '../../../types/tenant';
import type { DeviceProfile } from '../../../types/deviceProfile';
import type { AuditLog } from '../../../types/auditLog';
import type { DeviceCommand } from '../../../types/deviceCommand';
import { getHumanReadableCommandString, getCommandIssuer } from '../../../types/deviceCommand';
import type { Alarm } from '../../../types/alarm';
import type { DeviceSnapshot, DeviceWithSchedule } from '../../devices/map/utils';
import type { ExportJob } from '../../../store/api/exportJobApi';
import type { DeviceDropdownItem } from '../../../store/api/devicesApi';
import type { TFunction } from 'i18next';
import { getUnitTime } from '../../dashboards/utils';
import { JsonCell } from '../JsonCell';
import { ScheduleInputCell } from './ScheduleInputCellRenderer';
import { isSirenFunctionStateRed } from '../../../services/sirenService';

/**
 * Utility functions for rendering table cells for different entity types
 */

// Device cell renderers
export const createDeviceCellRenderer = (
  getDeviceProfileName: (device: Device) => string,
  getCustomerTitle: (device: Device & { customer?: { id: string; title: string; tenantId: string } }) => string | null,
  formatTimestamp: (timestamp: { seconds: number; nanoseconds: number }) => string,
  t: (key: string) => string,
) => {
  return (item: Device, column: ColumnDefinition<Device>): React.ReactNode => {
    switch (column.id) {
      case 'name':
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {item.name}
              </Typography>
            </Box>
          </Box>
        );
      case 'label':
        return item.label || '—';
      case 'visibility':
        return (
          <Chip
            label={item.public ? t('common.public') : t('common.private')}
            size="small"
            variant="outlined"
            color={item.public ? 'success' : 'default'}
            sx={{ textTransform: 'capitalize' }}
          />
        );
      case 'additionalInfo':
        return item.additionalInfo || '—';
      case 'type':
        return item.type ? (
          <Chip label={item.type} size="small" variant="outlined" sx={{ textTransform: 'capitalize' }} />
        ) : (
          '—'
        );
      case 'deviceProfile':
        return getDeviceProfileName(item);
      case 'customer':
        return getCustomerTitle(item) || '—';
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      case 'updatedTime':
        return formatTimestamp(item.updatedTime);
      default:
        return String(item[column.id as keyof Device] || '—');
    }
  };
};

// Customer cell renderers
export const createCustomerCellRenderer = (formatTimestamp: (timestamp: any) => string) => {
  return (item: Customer, column: ColumnDefinition<Customer>): React.ReactNode => {
    switch (column.id) {
      case 'title':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.title || '—'}
            </Typography>
          </Box>
        );
      case 'email':
        return item.email || '—';
      case 'phone':
        return item.phone || '—';
      case 'city':
        return item.city || '—';
      case 'country':
        return item.country || '—';
      case 'address':
        return item.address || '—';
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      default:
        return String(item[column.id as keyof Customer] || '—');
    }
  };
};

// User cell renderers
export const createUserCellRenderer = (
  getRoleName: (role: string) => string,
  customerMap: Map<string, string>,
  formatDate: (dateString: string) => string,
  tenantMap?: Map<string, string>,
) => {
  return (item: User, column: ColumnDefinition<User>): React.ReactNode => {
    switch (column.id) {
      case 'firstName':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.firstName}
            </Typography>
          </Box>
        );
      case 'lastName':
        return item.lastName;
      case 'email':
        return item.email;
      case 'role':
        return (
          <Chip
            label={getRoleName(item.role)}
            size="small"
            variant="outlined"
            color={item.role === 'SYS_ADMIN' ? 'error' : item.role === 'TENANT_ADMIN' ? 'warning' : 'default'}
          />
        );
      case 'customer':
        return item.customerId ? customerMap.get(item.customerId) || '—' : '—';
      case 'tenant':
        return item.tenantId && tenantMap ? tenantMap.get(item.tenantId) || '—' : '—';
      case 'phone':
        return item.phone || '—';
      case 'createdTime':
        return formatDate(item.createdTime);
      default:
        return String(item[column.id as keyof User] || '—');
    }
  };
};

// Tenant cell renderers
export const createTenantCellRenderer = (
  formatTimestamp: (timestamp: { seconds: number; nanoseconds: number }) => string,
) => {
  return (item: Tenant, column: ColumnDefinition<Tenant>): React.ReactNode => {
    switch (column.id) {
      case 'title':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.title}
            </Typography>
          </Box>
        );
      case 'name':
        return item.name || '—';
      case 'email':
        return item.email || '—';
      case 'phone':
        return item.phone || '—';
      case 'city':
        return item.city || '—';
      case 'state':
        return (item as any).state || '—';
      case 'country':
        return item.country || '—';
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      default:
        return String(item[column.id as keyof Tenant] || '—');
    }
  };
};

function checkCameraAvailable(item: DeviceSnapshot) {
  const value = item.pict;

  if (!value) return false;

  if (
    String(value)
      .charAt(0)
      .match(/^[0-9]+$/)
  ) {
    return true;
  }

  return false;
}

export const createTelemetryCellRenderer = (
  t: TFunction<'translation', undefined>,
  handleLocateDeviceClick: (snapshot: DeviceSnapshot) => void,
) => {
  return (item: DeviceSnapshot, column: ColumnDefinition<DeviceSnapshot>): React.ReactNode => {
    switch (column.id) {
      case 'name':
        return item.label || item.name || '—';
      case 'deviceName':
        return item.name || '—';
      case 'location': {
        const handleClick = (ev: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => {
          ev.stopPropagation();
          handleLocateDeviceClick(item);
        };

        if (item.lat && item.lon) {
          return (
            <Tooltip placement="top" title={t('pages.devices.locateDevice')}>
              <Link onClick={handleClick}>
                <LocationIcon fontSize="small" sx={{ fontSize: '1rem', ml: 0.5 }} />
              </Link>
            </Tooltip>
          );
        }

        return '';
      }
      case 'type':
        return item.type || '—';
      case 'status':
        if (item.type !== 'HWWS' && item.type !== 'LWC') {
          return '—';
        }

        if (item.type === 'HWWS' && item.sirenFunctionState) {
          const color = isSirenFunctionStateRed(item.sirenFunctionState) ? 'error' : 'default';

          return <Chip label={item.sirenFunctionState} size="small" color={color} variant="outlined" />;
        }

        if (item.type === 'LWC' && item.lightStatus) {
          const color = item.lightStatus === '1' ? 'error' : 'default';
          const label =
            item.lightStatus === '1'
              ? t('pages.devices.crossingLights.lightsOn')
              : t('pages.devices.crossingLights.lightsOff');

          return <Chip label={label} size="small" color={color} variant="outlined" />;
        }

        return '-';
      case 'camera':
        return checkCameraAvailable(item) ? t('pages.dashboards.camera') : '—';
      case 'timestamp':
        return getUnitTime(item.timestamp) || '—';
      default:
        return String(item[column.id as keyof DeviceSnapshot] || '—');
    }
  };
};

// Device Profile cell renderers
export const createDeviceProfileCellRenderer = (
  formatTimestamp: (timestamp: string) => string,
  t: (key: string) => string,
) => {
  return (item: DeviceProfile, column: ColumnDefinition<DeviceProfile>): React.ReactNode => {
    switch (column.id) {
      case 'name':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.name}
            </Typography>
          </Box>
        );
      case 'description':
        return item.description || '—';
      case 'isDefault':
        return item.isDefault ? t('common.yes') : t('common.no');
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      default:
        return String(item[column.id as keyof DeviceProfile] || '—');
    }
  };
};

// Audit Log cell renderers
export const createAuditLogCellRenderer = (
  formatTimestamp: (timestamp: string) => string,
  t: (key: string) => string,
) => {
  return (item: AuditLog, column: ColumnDefinition<AuditLog>): React.ReactNode => {
    const getStatusColor = (status: string | null) => {
      if (!status) return 'default';
      switch (status.toLowerCase()) {
        case 'success':
          return 'success';
        case 'failure':
        case 'error':
          return 'error';
        case 'pending':
        case 'in_progress':
          return 'warning';
        default:
          return 'default';
      }
    };

    switch (column.id) {
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      case 'entityType':
        return item.entityType ? (
          <Chip label={item.entityType} size="small" variant="outlined" sx={{ textTransform: 'capitalize' }} />
        ) : (
          '—'
        );
      case 'entityName':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.entityName || t('common.notSpecified')}
            </Typography>
          </Box>
        );
      case 'userName':
        return item.userName || t('common.notSpecified');
      case 'actionType':
        return item.actionType ? <Chip label={item.actionType} size="small" variant="outlined" /> : '—';
      case 'actionStatus':
        return item.actionStatus ? (
          <Chip
            label={item.actionStatus}
            size="small"
            color={getStatusColor(item.actionStatus) as any}
            variant="outlined"
            sx={{ textTransform: 'capitalize' }}
          />
        ) : (
          '—'
        );
      default:
        return String(item[column.id as keyof AuditLog] || '—');
    }
  };
};

// Device Command cell renderers
export const createDeviceCommandCellRenderer = (
  formatTimestamp: (timestamp: string) => string,
  t: (key: string) => string,
) => {
  return (item: DeviceCommand, column: ColumnDefinition<DeviceCommand>): React.ReactNode => {
    switch (column.id) {
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      case 'type':
        return item.type ? (
          <Chip label={item.type} size="small" variant="outlined" sx={{ textTransform: 'capitalize' }} />
        ) : (
          '—'
        );
      case 'command': {
        const cmds = getHumanReadableCommandString(item.command, t);
        return (
          <Box>
            {cmds.length > 0 ? cmds.map((c, i) => (
              <Typography key={i} variant="body2" sx={{ fontWeight: 500 }}>
                {c}
              </Typography>
            )) : (
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {t('common.notSpecified')}
              </Typography>
            )}
          </Box>
        );
      }
      case 'issuer':
        return getCommandIssuer(item) || t('common.notSpecified');
      default:
        return String(item[column.id as keyof DeviceCommand] || '—');
    }
  };
};

// Device Latest Telemetry cell renderer
export const createDeviceLatestTelemetryCellRenderer = (
  formatTimestamp: (timestamp: number) => string,
  t: (key: string) => string,
) => {
  return (item: any, column: ColumnDefinition<any>): React.ReactNode => {
    switch (column.id) {
      case 'formattedTimestamp':
        return formatTimestamp(item.timestamp);
      case 'key':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.key || t('common.notSpecified')}
            </Typography>
          </Box>
        );
      case 'value':
        // Let JsonCell handle all value types and JSON detection
        return <JsonCell value={item.value} />;
      default:
        return String(item[column.id] || '—');
    }
  };
};

// Device Attributes cell renderer
export const createDeviceAttributesCellRenderer = (
  formatTimestamp: (timestamp: number) => string,
  t: (key: string) => string,
) => {
  return (item: any, column: ColumnDefinition<any>): React.ReactNode => {
    switch (column.id) {
      case 'formattedTimestamp':
        return formatTimestamp(item.timestamp);
      case 'key':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.key || t('common.notSpecified')}
            </Typography>
          </Box>
        );
      case 'value':
        // Handle boolean values specially
        if (typeof item.value === 'boolean') {
          return item.value ? t('common.yes') : t('common.no');
        }
        // Let JsonCell handle all other value types and JSON detection
        return <JsonCell value={item.value} />;
      default:
        return String(item[column.id] || '—');
    }
  };
};

// Alarm cell renderers
export const createAlarmCellRenderer = (
  formatTimestamp: (timestamp: string) => string,
  t: (key: string) => string,
  deviceMap?: Map<string, DeviceDropdownItem | null>, // originatorId -> device
) => {
  return (item: Alarm, column: ColumnDefinition<Alarm>): React.ReactNode => {
    const getSeverityColor = (severity: string) => {
      switch (severity) {
        case 'CRITICAL':
          return 'error';
        case 'MAJOR':
          return 'warning';
        case 'MINOR':
          return 'info';
        case 'WARNING':
          return 'warning';
        default:
          return 'default';
      }
    };

    switch (column.id) {
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      case 'startTs':
        return formatTimestamp(item.startTs);
      case 'endTs':
        return item.endTs ? formatTimestamp(item.endTs) : t('pages.deviceAlarms.active');
      case 'ackTs':
        return item.ackTs ? formatTimestamp(item.ackTs) : '—';
      case 'label':
        return deviceMap?.get(item.originatorId)?.label || '—';
      case 'deviceType':
        return deviceMap?.get(item.originatorId)?.type || '—';
      case 'type':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.type}
            </Typography>
          </Box>
        );
      case 'originator':
        const deviceLabel = deviceMap?.get(item.originatorId)?.name || '—';
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {deviceLabel}
            </Typography>
          </Box>
        );
      case 'severity':
        return (
          <Chip
            label={item.severity}
            size="small"
            color={getSeverityColor(item.severity) as any}
            variant="outlined"
            sx={{ textTransform: 'capitalize' }}
          />
        );
      case 'status':
        const status = item.cleared
          ? item.acknowledged
            ? t('pages.deviceAlarms.clearedAck')
            : t('pages.deviceAlarms.cleared')
          : item.acknowledged
            ? t('pages.deviceAlarms.activeAck')
            : t('pages.deviceAlarms.active');

        const statusColor = item.cleared ? 'success' : item.acknowledged ? 'info' : 'error';

        return <Chip label={status} size="small" color={statusColor as any} variant="outlined" />;
      case 'acknowledged':
        return (
          <Chip
            label={item.acknowledged ? t('common.yes') : t('common.no')}
            size="small"
            color={item.acknowledged ? 'success' : 'default'}
            variant="outlined"
          />
        );
      case 'cleared':
        return (
          <Chip
            label={item.cleared ? t('common.yes') : t('common.no')}
            size="small"
            color={item.cleared ? 'success' : 'error'}
            variant="outlined"
          />
        );
      default:
        return String(item[column.id as keyof Alarm] || '—');
    }
  };
};

export const createImageScheduleCellRenderer = (
  toggleDeviceEnabled: (deviceId: string) => void,
  updateDeviceInput: (deviceId: string, field: string, value: Record<string, string[]>) => void,
) => {
  return (item: DeviceWithSchedule, column: ColumnDefinition<DeviceWithSchedule>): React.ReactNode => {
    switch (column.id) {
      case 'name':
        return item.name || '—';
      case 'imei':
        return item.imei || '—';
      case 'nodeId':
        return item.nodeId || '—';
      case 'imgHoldEnable':
        return item.imgHoldEnable || '—';
      case 'imgHoldStart':
        return item.imgHoldStart || '—';
      case 'imgHoldEnd':
        return item.imgHoldEnd || '—';
      case 'scheduleEnabled':
        return (
          <Checkbox color="primary" checked={item.scheduleEnabled} onChange={() => toggleDeviceEnabled(item.id)} />
        );
      case 'scheduleInput':
        return (
          <ScheduleInputCell
            value={item.schedule}
            onChange={(newValue) => updateDeviceInput(item.id, 'schedule', newValue)}
          />
        );
      default:
        return String(item[column.id as keyof DeviceWithSchedule] || '—');
    }
  };
};

// Export job cell renderer
export const createExportJobCellRenderer = (
  formatTimestamp: (timestamp: number) => string,
  formatISODate: (isoDate: string) => string,
  handleDownload: (exportJob: ExportJob) => void,
  t: TFunction,
) => {
  return (item: ExportJob, column: ColumnDefinition<ExportJob>): React.ReactNode => {
    switch (column.id) {
      case 'status': {
        let color: 'default' | 'warning' | 'info' | 'success' | 'error' = 'default';
        let label: string = item.status;

        switch (item.status) {
          case 'PENDING':
            color = 'warning';
            label = t('pages.exports.status.pending');
            break;
          case 'RUNNING':
            color = 'info';
            label = t('pages.exports.status.running');
            break;
          case 'COMPLETED':
            color = 'success';
            label = t('pages.exports.status.completed');
            break;
          case 'FAILED':
            color = 'error';
            label = t('pages.exports.status.failed');
            break;
        }

        return <Chip label={label} size="small" color={color} />;
      }
      case 'deviceCount':
        return (
          <Typography variant="body2">
            {item.deviceIds.length} {t('pages.exports.devices')}
          </Typography>
        );
      case 'dateRange': {
        const startDate = new Date(item.startDate).toLocaleDateString();
        const endDate = new Date(item.endDate).toLocaleDateString();
        return (
          <Box sx={{ whiteSpace: 'nowrap' }}>
            <Typography variant="body2" component="span" sx={{ fontSize: '0.875rem' }}>
              {startDate}
            </Typography>
            <Typography variant="body2" component="span" sx={{ fontSize: '0.75rem', color: 'text.secondary', mx: 0.5 }}>
              —
            </Typography>
            <Typography variant="body2" component="span" sx={{ fontSize: '0.875rem' }}>
              {endDate}
            </Typography>
          </Box>
        );
      }
      case 'createdAt':
        return formatTimestamp(item.createdAt);
      case 'completedAt':
        return item.completedAt ? formatISODate(item.completedAt) : '—';
      case 'download':
        return item.status === 'COMPLETED' && item.signedUrl ? (
          <Tooltip title={t('pages.exports.downloadExport')}>
            <IconButton
              size="small"
              onClick={() => handleDownload(item)}
              sx={{
                color: 'action.active',
                '&:hover': {
                  color: 'primary.main',
                },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : null;
      default:
        return String(item[column.id as keyof ExportJob] || '—');
    }
  };
};

// Site cell renderers
import type { Site } from '../../../types/site';

export const createSiteCellRenderer = (
  formatTimestamp: (timestamp: any) => string,
  customerMap: Map<string, string>,
) => {
  return (item: Site, column: ColumnDefinition<Site>): React.ReactNode => {
    switch (column.id) {
      case 'name':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {item.name}
            </Typography>
          </Box>
        );
      case 'customer':
        return item.customerId ? customerMap.get(item.customerId) || '—' : '—';
      case 'latitude':
        return item.latitude?.toFixed(6) || '—';
      case 'longitude':
        return item.longitude?.toFixed(6) || '—';
      case 'notes':
        return item.notes ? (
          <Tooltip title={item.notes}>
            <Typography
              variant="body2"
              sx={{
                maxWidth: 200,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {item.notes}
            </Typography>
          </Tooltip>
        ) : (
          '—'
        );
      case 'createdTime':
        return formatTimestamp(item.createdTime);
      default:
        return String(item[column.id as keyof Site] || '—');
    }
  };
};
