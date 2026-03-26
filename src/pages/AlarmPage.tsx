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
  TextField,
  InputAdornment,
} from '@mui/material';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { MultiSelectFilter } from '../components/common/MultiSelectFilter';
import {
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useGetAlarmsQuery, useGetCustomersForDropdownQuery, useGetDevicesForDropdownQuery, useAcknowledgeAlarmMutation, useClearAlarmMutation } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { AlarmDetailsModal } from '../components/alarms/AlarmDetailsModal';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { getOriginatorDeviceMap } from '../utils/mappers';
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

export const AlarmPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showSuccess, showError } = useNotification();
  const { isTenantAdmin } = useRoleUtils();

  // Read customerId from query string for TENANT_ADMIN customer filter
  const queryCustomerId = searchParams.get('customerId') || '';

  const [selectedAlarm, setSelectedAlarm] = useState<Alarm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('customerAlarmsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  
  // Customer filter state (for TENANT_ADMIN)
  const [customerFilter, setCustomerFilter] = useState(queryCustomerId);

  // Sync customer filter from query string on mount
  useEffect(() => {
    if (queryCustomerId) {
      setCustomerFilter(queryCustomerId);
    }
  }, [queryCustomerId]);

  // Filter state
  const [deviceNameFilter, setDeviceNameFilter] = useState('');
  const [deviceLabelFilter, setDeviceLabelFilter] = useState('');
  const [debouncedDeviceNameFilter, setDebouncedDeviceNameFilter] = useState('');
  const [debouncedDeviceLabelFilter, setDebouncedDeviceLabelFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState<AlarmSeverity[]>([]);
  const [statusFilter, setStatusFilter] = useState<AlarmStatus[]>([]);

  // Debounce text filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDeviceNameFilter(deviceNameFilter);
      setDebouncedDeviceLabelFilter(deviceLabelFilter);
    }, 300);

    return () => clearTimeout(timer);
  }, [deviceNameFilter, deviceLabelFilter]);
  
  // Date range state
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  });

  // Mutations
  const [acknowledgeAlarm] = useAcknowledgeAlarmMutation();
  const [clearAlarm] = useClearAlarmMutation();

  // Fetch customers for dropdown (TENANT_ADMIN only)
  const { data: allCustomers } = useGetCustomersForDropdownQuery(undefined, {
    skip: !isTenantAdmin(),
  });

  // Customer filter options
  const filterCustomerOptions = useMemo(() => {
    return allCustomers || [];
  }, [allCustomers]);

  // Determine customerIds for the API query
  const activeCustomerIds = useMemo(() => {
    if (isTenantAdmin() && customerFilter) {
      return [customerFilter];
    }
    return undefined; // Backend filters by user's role/permissions
  }, [isTenantAdmin, customerFilter]);

  const {
    data: alarmsData,
    error: alarmsError,
    isLoading: alarmsLoading,
  } = useGetAlarmsQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    severityList: severityFilter.length > 0 ? severityFilter : undefined,
    statusList: statusFilter.length > 0 ? statusFilter : undefined,
    deviceNameText: debouncedDeviceNameFilter.trim() || undefined,
    deviceLabelText: debouncedDeviceLabelFilter.trim() || undefined,
    customerIds: activeCustomerIds,
    startDate: dateRange.start.toISOString(),
    endDate: dateRange.end.toISOString(),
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
    return getOriginatorDeviceMap(allDevices, originatorIds);
  }, [allDevices, originatorIds]);

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedAlarms = alarms;

  // Reset pagination when filters change
  useEffect(() => {
    setPage(0);
  }, [severityFilter, statusFilter, dateRange, customerFilter, debouncedDeviceNameFilter, debouncedDeviceLabelFilter]);

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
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

  const handleSeverityFilterChange = useCallback((value: AlarmSeverity[]) => {
    setSeverityFilter(value);
  }, []);

  const handleStatusFilterChange = useCallback((value: AlarmStatus[]) => {
    setStatusFilter(value);
  }, []);

  const handleClearAllFilters = useCallback(() => {
    setDeviceNameFilter('');
    setDeviceLabelFilter('');
    setDebouncedDeviceNameFilter('');
    setDebouncedDeviceLabelFilter('');
    setSeverityFilter([]);
    setStatusFilter([]);
    setCustomerFilter('');
    setSearchParams({});
  }, [setSearchParams]);

  const handleDateRangeChange = useCallback((newDateRange: DateRange) => {
    setDateRange(newDateRange);
  }, []);

  const handleCustomerFilterChange = useCallback((value: string) => {
    setCustomerFilter(value);
    // Update query string
    if (value) {
      setSearchParams({ customerId: value });
    } else {
      setSearchParams({});
    }
  }, [setSearchParams]);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, alarm: Alarm) => {
      handleAlarmClick(alarm);
    },
    [handleAlarmClick],
  );

  // #endregion Event handlers

  // All roles (TENANT_ADMIN, CUSTOMER_MANAGER, CUSTOMER_USER) can acknowledge/clear alarms
  const canManageAlarms = true;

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

  const showCheckbox = false;

  const { getAlarmColumnLabel } = useTableColumnLabels();

  const renderAlarmCell = useMemo(
    () => createAlarmCellRenderer(formatTimestamp, t, originatorDeviceMap),
    [formatTimestamp, t, originatorDeviceMap],
  );

  // Get selected alarm from the list for menu actions
  const selectedAlarmForMenu = selectedRowId ? alarms.find(a => a.id === selectedRowId) : null;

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
          
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: isTenantAdmin() ? 'repeat(5, minmax(0, 1fr)) auto' : 'repeat(4, minmax(0, 1fr)) auto',
              },
              gap: 2,
              alignItems: 'end',
            }}
          >
            {isTenantAdmin() && (
              <SearchableSelect
                options={filterCustomerOptions.map(c => ({ id: c.id, label: c.title }))}
                value={customerFilter ? (filterCustomerOptions.find(c => c.id === customerFilter) ? { id: customerFilter, label: filterCustomerOptions.find(c => c.id === customerFilter)!.title } : null) : null}
                onChange={(newValue) => handleCustomerFilterChange(newValue?.id || '')}
                label={t('common.filterByCustomer')}
                placeholder={t('common.allCustomers')}
                variant="compact"
              />
            )}

            <TextField
              size="small"
              placeholder={t('common.filterByName')}
              value={deviceNameFilter}
              onChange={(e) => setDeviceNameFilter(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
                htmlInput: {
                  'aria-label': t('common.filterByName'),
                },
              }}
            />

            <TextField
              size="small"
              placeholder={t('common.filterByLabel')}
              value={deviceLabelFilter}
              onChange={(e) => setDeviceLabelFilter(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
                htmlInput: {
                  'aria-label': t('common.filterByLabel'),
                }
              }}
            />
            <MultiSelectFilter
              label={t('pages.customerAlarms.severity')}
              value={severityFilter}
              options={SEVERITY_OPTIONS}
              onChange={handleSeverityFilterChange as (value: string[]) => void}
            />

            <MultiSelectFilter
              label={t('pages.customerAlarms.status')}
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={handleStatusFilterChange as (value: string[]) => void}
              getOptionLabel={(status) => t(`pages.customerAlarms.statusOption.${status.toLowerCase()}`)}
            />

            <Button
              variant="outlined"
              onClick={handleClearAllFilters}
              disabled={
                severityFilter.length === 0
                && statusFilter.length === 0
                && customerFilter === ''
                && deviceNameFilter.trim() === ''
                && deviceLabelFilter.trim() === ''
              }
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
            onSearchChange={() => {}}
            numSelected={0}
            showAddButton={false}
            showSearch={false}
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
                totalColumns={alarmColumns.length + (showCheckbox ? 1 : 0) + 1}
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
          {canManageAlarms && selectedAlarmForMenu && !selectedAlarmForMenu.acknowledged && (
            <MenuItem onClick={handleAcknowledgeAlarm}>
              <ListItemIcon>
                <CheckCircleIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('pages.customerAlarms.acknowledge')} />
            </MenuItem>
          )}
          {canManageAlarms && selectedAlarmForMenu && !selectedAlarmForMenu.cleared && (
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