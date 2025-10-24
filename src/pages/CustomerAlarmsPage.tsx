import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TableContainer,
  Table,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Button,
  Chip,
  FormControl,
  InputLabel,
  Select,
  OutlinedInput,
  type SelectChangeEvent,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { useGetAlarmsQuery, useGetCustomerShortInfoQuery, useGetDevicesForDropdownQuery, useAcknowledgeAlarmMutation, useClearAlarmMutation } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { AlarmDetailsModal } from '../components/alarms/AlarmDetailsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useNotification } from '../hooks/useNotification';
import { DateRangeFilter, type DateRange } from '../components/common/DateRangeFilter';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  alarmColumns,
  createAlarmCellRenderer,
} from '../components/common/DataTable';
import type { Alarm, AlarmSeverity, AlarmStatus } from '../types/alarm';

// Severity options
const SEVERITY_OPTIONS: AlarmSeverity[] = ['CRITICAL', 'MAJOR', 'MINOR', 'WARNING'];

// Status options
const STATUS_OPTIONS: AlarmStatus[] = ['ANY', 'ACTIVE', 'CLEARED', 'ACK', 'UNACK'];

export const CustomerAlarmsPage: React.FC = () => {
  const { t } = useTranslation();
  const { customerId } = useParams<{ customerId: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { showSuccess, showError } = useNotification();

  // Fetch customer information for breadcrumb
  const { data: customer } = useGetCustomerShortInfoQuery(customerId!, {
    skip: !customerId,
  });

  const [selectedAlarm, setSelectedAlarm] = useState<Alarm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('customerAlarmsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  
  // Filter state
  const [severityFilter, setSeverityFilter] = useState<AlarmSeverity[]>([]);
  const [statusFilter, setStatusFilter] = useState<AlarmStatus[]>([]);
  
  // Date range state
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  });

  // Mutations
  const [acknowledgeAlarm] = useAcknowledgeAlarmMutation();
  const [clearAlarm] = useClearAlarmMutation();
  
  // Set up breadcrumb for customer
  useEffect(() => {
    if (customer && customerId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: customerId,
        name: customer.title || 'Untitled Customer',
        type: 'customer',
      });
    }

    return () => {
      if (customerId && breadcrumbContext) {
        breadcrumbContext.removeEntity(customerId);
      }
    };
  }, [customer?.title, customerId]);

  const {
    data: alarmsData,
    error: alarmsError,
    isLoading: alarmsLoading,
  } = useGetAlarmsQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    severityList: severityFilter.length > 0 ? severityFilter : undefined,
    statusList: statusFilter.length > 0 ? statusFilter : undefined,
    customerIds: customerId ? [customerId] : undefined,
    startDate: dateRange.start.toISOString(),
    endDate: dateRange.end.toISOString(),
  }, {
    skip: !customerId, // Skip query if customerId is not available
  });

  // Extract alarms and pagination info from API response
  const alarms = useMemo(() => alarmsData?.alarms || [], [alarmsData?.alarms]);
  const totalElements = alarmsData?.totalElements || 0;

  // Extract unique originator IDs from alarms
  const originatorIds = useMemo(() => {
    return Array.from(new Set(alarms.map(alarm => alarm.originatorId)));
  }, [alarms]);

  // Fetch all devices for dropdown to get device names
  const { data: allDevices } = useGetDevicesForDropdownQuery();

  // Create a map of originatorId -> device name for the alarms
  const originatorDeviceMap = useMemo(() => {
    const map = new Map<string, string>();
    
    if (allDevices) {
      // Filter devices that match our originatorIds and create the map
      originatorIds.forEach(originatorId => {
        const device = allDevices.find(d => d.id === originatorId);
        if (device) {
          // Use device name
          map.set(originatorId, device.name);
        } else {
          // Device not found, use fallback
          map.set(originatorId, '—');
        }
      });
    } else {
      // Devices not loaded yet, use fallback for all
      originatorIds.forEach(originatorId => {
        map.set(originatorId, '—');
      });
    }
    
    return map;
  }, [allDevices, originatorIds]);

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedAlarms = alarms;

  // Reset pagination when filters change
  useEffect(() => {
    setPage(0);
  }, [severityFilter, statusFilter, dateRange]);

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('customerAlarmsPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleAlarmClick = useCallback((alarm: Alarm) => {
    setSelectedAlarm(alarm);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedAlarm(null);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, alarmId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(alarmId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewAlarm = useCallback(() => {
    if (selectedRowId) {
      const alarm = alarms.find((a) => a.id === selectedRowId);
      if (alarm) {
        handleAlarmClick(alarm);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, alarms, handleAlarmClick, handleRowMenuClose]);

  const handleAcknowledgeAlarm = useCallback(async () => {
    if (selectedRowId) {
      try {
        await acknowledgeAlarm(selectedRowId).unwrap();
        showSuccess(t('pages.customerAlarms.acknowledgeSuccess'));
      } catch (error) {
        showError(t('pages.customerAlarms.acknowledgeError'));
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, acknowledgeAlarm, showSuccess, showError, t, handleRowMenuClose]);

  const handleClearAlarm = useCallback(async () => {
    if (selectedRowId) {
      try {
        await clearAlarm(selectedRowId).unwrap();
        showSuccess(t('pages.customerAlarms.clearSuccess'));
      } catch (error) {
        showError(t('pages.customerAlarms.clearError'));
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, clearAlarm, showSuccess, showError, t, handleRowMenuClose]);

  const handleSeverityFilterChange = useCallback((event: SelectChangeEvent<string[]>) => {
    const value = event.target.value;
    setSeverityFilter(typeof value === 'string' ? value.split(',') as AlarmSeverity[] : value as AlarmSeverity[]);
  }, []);

  const handleStatusFilterChange = useCallback((event: SelectChangeEvent<string[]>) => {
    const value = event.target.value;
    setStatusFilter(typeof value === 'string' ? value.split(',') as AlarmStatus[] : value as AlarmStatus[]);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSeverityFilter([]);
    setStatusFilter([]);
  }, []);

  const handleDateRangeChange = useCallback((newDateRange: DateRange) => {
    setDateRange(newDateRange);
  }, []);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, alarm: Alarm) => {
      handleAlarmClick(alarm);
    },
    [handleAlarmClick],
  );

  // #endregion Event handlers

  const formatTimestamp = useCallback(
    (timestamp: string) => {
      try {
        if (typeof timestamp === 'string') {
          return new Date(timestamp).toLocaleString();
        }
        return t('common.unknown');
      } catch (error) {
        return t('common.unknown');
      }
    },
    [t],
  );

  const showCheckbox = false; // Alarms are read-only for selection, actions are done via menu

  const { getAlarmColumnLabel } = useTableColumnLabels();
  const renderAlarmCell = createAlarmCellRenderer(formatTimestamp, t, originatorDeviceMap);

  // Get selected alarm from the list for menu actions
  const selectedAlarmForMenu = selectedRowId ? alarms.find(a => a.id === selectedRowId) : null;

  // If customerId is not available, show error
  if (!customerId) {
    return (
      <ErrorBoundary>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500, color: 'error.main' }}>
            {t('pages.customerAlarms.invalidCustomer')}
          </Typography>
        </Box>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.customerAlarms.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.customerAlarms.subtitle')}
        </Typography>

        {/* Date Range Filter */}
        <DateRangeFilter
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
          translationPrefix="pages.customerAlarms"
        />

        {/* Filters */}
        <Paper sx={{ p: 3, mb: 2 }}>
          <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <FilterIcon />
            {t('pages.customerAlarms.filters')}
          </Typography>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr) auto' }, gap: 2, alignItems: 'end' }}>
            <FormControl size="small">
              <InputLabel>{t('pages.customerAlarms.severity')}</InputLabel>
              <Select<string[]>
                multiple
                value={severityFilter}
                onChange={handleSeverityFilterChange}
                input={<OutlinedInput label={t('pages.customerAlarms.severity')} />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {(selected as string[]).map((value) => (
                      <Chip key={value} label={value} size="small" />
                    ))}
                  </Box>
                )}
              >
                {SEVERITY_OPTIONS.map((severity) => (
                  <MenuItem key={severity} value={severity}>
                    {severity}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small">
              <InputLabel>{t('pages.customerAlarms.status')}</InputLabel>
              <Select<string[]>
                multiple
                value={statusFilter}
                onChange={handleStatusFilterChange}
                input={<OutlinedInput label={t('pages.customerAlarms.status')} />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {(selected as string[]).map((value) => (
                      <Chip key={value} label={t(`pages.customerAlarms.statusOption.${value.toLowerCase()}`)} size="small" />
                    ))}
                  </Box>
                )}
              >
                {STATUS_OPTIONS.map((status) => (
                  <MenuItem key={status} value={status}>
                    {t(`pages.customerAlarms.statusOption.${status.toLowerCase()}`)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Button
              variant="outlined"
              onClick={handleClearFilters}
              disabled={severityFilter.length === 0 && statusFilter.length === 0}
              sx={{ height: '40px' }}
            >
              {t('common.clearFilters')}
            </Button>
          </Box>
        </Paper>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder=""
            searchTerm=""
            onSearchChange={() => {}} // No search functionality for customer alarms
            numSelected={0}
            showAddButton={false} // No add button for alarms
            showSearch={false} // Hide search input
          />

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={alarmColumns}
                showCheckbox={showCheckbox}
                numSelected={0}
                rowCount={paginatedAlarms.length}
                showActions={true}
                actionsLabel={t('common.actions')}
                getColumnLabel={getAlarmColumnLabel}
              />
              <DataTableBody
                data={paginatedAlarms}
                columns={alarmColumns}
                showCheckbox={showCheckbox}
                selected={[]}
                onRowClick={handleRowClick}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(item) => item.id}
                renderCell={renderAlarmCell}
                showActions={true}
                isLoading={alarmsLoading}
                isError={!!alarmsError}
                loadingText={t('common.loading')}
                errorText={t('pages.customerAlarms.loadError')}
                noDataText={t('pages.customerAlarms.noAlarmsFound')}
                totalColumns={alarmColumns.length + (showCheckbox ? 1 : 0) + 1} // +1 for actions
              />
            </Table>
          </TableContainer>
          <DataTablePagination
            rowsPerPageOptions={[5, 10, 25, 50, 100]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          <MenuItem onClick={handleViewAlarm}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('common.viewDetails')} />
          </MenuItem>
          {selectedAlarmForMenu && !selectedAlarmForMenu.acknowledged && (
            <MenuItem onClick={handleAcknowledgeAlarm}>
              <ListItemIcon>
                <CheckCircleIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('pages.customerAlarms.acknowledge')} />
            </MenuItem>
          )}
          {selectedAlarmForMenu && !selectedAlarmForMenu.cleared && (
            <MenuItem onClick={handleClearAlarm}>
              <ListItemIcon>
                <ClearIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('pages.customerAlarms.clearAlarm')} />
            </MenuItem>
          )}
        </Menu>

        <AlarmDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          alarm={selectedAlarm}
        />
      </Box>
    </ErrorBoundary>
  );
};