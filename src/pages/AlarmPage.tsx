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
  List,
  ListItemButton,
} from '@mui/material';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { MultiSelectFilter } from '../components/common/MultiSelectFilter';
import {
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  Dashboard as DashboardIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useGetAlarmsQuery, useGetCustomersForDropdownQuery, useGetDevicesForDropdownQuery, useAcknowledgeAlarmMutation, useClearAlarmMutation, useBatchAlarmActionMutation } from '../store/api';
import { useGetCustomerDashboardsQuery } from '../store/api/customersApi';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { AlarmDetailsModal } from '../components/alarms/AlarmDetailsModal';
import { BaseDetailsModal } from '../components/common/modals/BaseDetailsModal';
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
import type { Alarm, AlarmSeverity, AlarmStatus, BatchAlarmAction } from '../types/alarm';
import { createAlarmToolbarActions } from '../utils/alarmToolbarActions';

// Severity options
const SEVERITY_OPTIONS: AlarmSeverity[] = ['CRITICAL', 'MAJOR', 'MINOR', 'WARNING'];

// Status options
const STATUS_OPTIONS: AlarmStatus[] = ['ANY', 'ACTIVE', 'CLEARED', 'ACK', 'UNACK'];

const parseStatusListParam = (statusListParam: string | null): AlarmStatus[] => {
  if (!statusListParam) {
    return [];
  }

  const allowedStatuses = new Set<AlarmStatus>(STATUS_OPTIONS);

  return statusListParam
    .split(',')
    .map((status) => status.trim().toUpperCase())
    .filter((status): status is AlarmStatus => allowedStatuses.has(status as AlarmStatus));
};

export const AlarmPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showSuccess, showError } = useNotification();
  const { isTenantAdmin } = useRoleUtils();

  // Read customerId from query string for TENANT_ADMIN customer filter
  const queryCustomerId = searchParams.get('customerId') || '';

  const [selectedAlarm, setSelectedAlarm] = useState<Alarm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dashboardDialogOpen, setDashboardDialogOpen] = useState(false);
  const [selectedAlarmForDashboard, setSelectedAlarmForDashboard] = useState<Alarm | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('customerAlarmsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  
  // Customer filter state (for TENANT_ADMIN)
  const [customerFilter, setCustomerFilter] = useState(queryCustomerId);

  // Sync customer filter from query string on mount
  useEffect(() => {
    if (queryCustomerId) {
      setCustomerFilter(queryCustomerId);
    }
  }, [queryCustomerId]);

  // Filter state
  const [severityFilter, setSeverityFilter] = useState<AlarmSeverity[]>([]);
  const [statusFilter, setStatusFilter] = useState<AlarmStatus[]>(() => parseStatusListParam(searchParams.get('statusList')));

  // Sync status filter with URL query string
  useEffect(() => {
    const statusFilterFromUrl = parseStatusListParam(searchParams.get('statusList'));

    if (statusFilter.join(',') !== statusFilterFromUrl.join(',')) {
      setStatusFilter(statusFilterFromUrl);
    }
  }, [searchParams, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setPage(0);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);
  
  // Date range state (null = "All Time", no filtering)
  const [dateRange, setDateRange] = useState<DateRange | null>(null);

  // Mutations
  const [acknowledgeAlarm] = useAcknowledgeAlarmMutation();
  const [clearAlarm] = useClearAlarmMutation();
  const [batchAlarmAction] = useBatchAlarmActionMutation();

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
    textSearch: debouncedSearchTerm.trim() || undefined,
    severityList: severityFilter.length > 0 ? severityFilter : undefined,
    statusList: statusFilter.length > 0 ? statusFilter : undefined,
    customerIds: activeCustomerIds,
    startDate: dateRange?.start.toISOString(),
    endDate: dateRange?.end.toISOString(),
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

  const {
    data: customerDashboardsData,
    isFetching: customerDashboardsLoading,
    isError: customerDashboardsError,
    // TODO ITMR-570 replace/adjust this query when BE solution for fetching dashboards by originatorId is implemented
  } = useGetCustomerDashboardsQuery(
    {
      customerId: selectedAlarmForDashboard?.customerId ?? '',
      // TODO ITMR-570 refactor pagination depending on BE solution
      page: 1,
      limit: 100,
    },
    {
      skip: !dashboardDialogOpen || !selectedAlarmForDashboard?.customerId,
    },
  );

  // Create a map of originatorId -> device name for the alarms
  const originatorDeviceMap = useMemo(() => {
    return getOriginatorDeviceMap(allDevices, originatorIds);
  }, [allDevices, originatorIds]);

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedAlarms = alarms;

  // Reset pagination when filters change
  useEffect(() => {
    setPage(0);
  }, [severityFilter, statusFilter, dateRange, customerFilter]);

  useEffect(() => {
    if (dashboardDialogOpen && !customerDashboardsLoading && customerDashboardsError) {
      showError(t('pages.customerAlarms.dashboardLoadError'));
    }
  }, [dashboardDialogOpen, customerDashboardsLoading, customerDashboardsError, showError, t]);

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

  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = paginatedAlarms.map((alarm) => alarm.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [paginatedAlarms],
  );

  // TODO refactor:
  // consider to move checkbox click handler to DataTableBody, for example onSelectedChange/onRowSelectedChange.
  // OR maybe move selected state and all necessary logic to DataTable level.
  // In case of moving it to DataTable, refactor other components
  const handleCheckboxClick = useCallback(
    (_event: React.MouseEvent<unknown>, id: string) => {
      const selectedIndex = selected.indexOf(id);
      let newSelected: readonly string[] = [];

      if (selectedIndex === -1) {
        newSelected = newSelected.concat(selected, id);
      } else if (selectedIndex === 0) {
        newSelected = newSelected.concat(selected.slice(1));
      } else if (selectedIndex === selected.length - 1) {
        newSelected = newSelected.concat(selected.slice(0, -1));
      } else if (selectedIndex > 0) {
        newSelected = newSelected.concat(selected.slice(0, selectedIndex), selected.slice(selectedIndex + 1));
      }

      setSelected(newSelected);
    },
    [selected],
  );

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
      } catch {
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
      } catch {
        showError(t('pages.customerAlarms.clearError'));
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, clearAlarm, showSuccess, showError, t, handleRowMenuClose]);

  const handleBatchAction = useCallback(
    async (action: BatchAlarmAction) => {
      if (selected.length === 0) return;

      try {
        await batchAlarmAction({ ids: Array.from(selected), action }).unwrap();

        if (action === 'ACKNOWLEDGE') {
          showSuccess(t('pages.customerAlarms.acknowledgeSuccess'));
        } else if (action === 'CLEAR') {
          showSuccess(t('pages.customerAlarms.clearSuccess'));
        } else if (action === 'CLEAR_AND_ACKNOWLEDGE') {
          showSuccess(t('pages.customerAlarms.clearAndAcknowledgeSuccess'));
        }

        setSelected([]);
      } catch {
        if (action === 'ACKNOWLEDGE') {
          showError(t('pages.customerAlarms.acknowledgeError'));
        } else if (action === 'CLEAR') {
          showError(t('pages.customerAlarms.clearError'));
        } else if (action === 'CLEAR_AND_ACKNOWLEDGE') {
          showError(t('pages.customerAlarms.clearAndAcknowledgeError'));
        }
      }
    },
    [selected, batchAlarmAction, showSuccess, showError, t],
  );

  const handleBatchAcknowledge = useCallback(() => {
    void handleBatchAction('ACKNOWLEDGE');
  }, [handleBatchAction]);

  const handleBatchClear = useCallback(() => {
    void handleBatchAction('CLEAR');
  }, [handleBatchAction]);

  const handleBatchClearAndAcknowledge = useCallback(() => {
    void handleBatchAction('CLEAR_AND_ACKNOWLEDGE');
  }, [handleBatchAction]);

  const handleOpenDashboardDialog = useCallback(() => {
    if (selectedRowId) {
      const alarm = alarms.find((a) => a.id === selectedRowId);
      if (alarm) {
        setSelectedAlarmForDashboard(alarm);
        setDashboardDialogOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, alarms, handleRowMenuClose]);

  const handleCloseDashboardDialog = useCallback(() => {
    setDashboardDialogOpen(false);
    setSelectedAlarmForDashboard(null);
  }, []);

  const handleDashboardSelect = useCallback(
    (dashboardId: string) => {
      if (!selectedAlarmForDashboard) {
        return;
      }

      navigate(`/dashboards/${dashboardId}/devices/${selectedAlarmForDashboard.originatorId}`);
      handleCloseDashboardDialog();
    },
    [navigate, selectedAlarmForDashboard, handleCloseDashboardDialog],
  );

  const handleSeverityFilterChange = useCallback((value: AlarmSeverity[]) => {
    setSeverityFilter(value);
  }, []);

  const handleStatusFilterChange = useCallback((value: AlarmStatus[]) => {
    setStatusFilter(value);

    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);

      if (value.length > 0) {
        next.set('statusList', value.join(','));
      } else {
        next.delete('statusList');
      }

      return next;
    });
  }, [setSearchParams]);

  const handleClearAllFilters = useCallback(() => {
    setSeverityFilter([]);
    setStatusFilter([]);
    setCustomerFilter('');
    setSelected([]);
    setSearchParams({});
  }, [setSearchParams]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
  }, []);

  const handleDateRangeChange = useCallback((newDateRange: DateRange | null) => {
    setDateRange(newDateRange);
  }, []);

  const handleCustomerFilterChange = useCallback((value: string) => {
    setCustomerFilter(value);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);

      if (value) {
        next.set('customerId', value);
      } else {
        next.delete('customerId');
      }

      return next;
    });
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
      } catch {
        return t('common.unknown');
      }
    },
    [t],
  );

  const showCheckbox = true;

  const { getAlarmColumnLabel } = useTableColumnLabels();

  const renderAlarmCell = useMemo(
    () => createAlarmCellRenderer(formatTimestamp, t, originatorDeviceMap),
    [formatTimestamp, t, originatorDeviceMap],
  );

  const toolbarActions = useMemo(() => {
    if (selected.length === 0) {
      return [];
    }

    return createAlarmToolbarActions({
      t,
      translationPrefix: 'pages.customerAlarms',
      onAcknowledge: handleBatchAcknowledge,
      onClear: handleBatchClear,
      onClearAndAcknowledge: handleBatchClearAndAcknowledge,
    });
  }, [selected.length, t, handleBatchAcknowledge, handleBatchClear, handleBatchClearAndAcknowledge]);

  // Get selected alarm from the list for menu actions
  const selectedAlarmForMenu = selectedRowId ? alarms.find(a => a.id === selectedRowId) : null;
  const customerDashboards = customerDashboardsData?.data ?? [];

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
          allowAllTime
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
                md: isTenantAdmin() ? 'repeat(3, minmax(0, 1fr)) auto' : 'repeat(2, minmax(0, 1fr)) auto',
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
              }
              sx={{ height: '40px' }}
            >
              {t('common.clearFilters')}
            </Button>
          </Box>
        </Paper>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('common.searchText')}
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            numSelected={selected.length}
            selectedLabel={t('pages.customerAlarms.selected')}
            actions={toolbarActions}
            showAddButton={false}
            showDeleteButton={false}
            showSearch={true}
          />

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={alarmColumns}
                showCheckbox={showCheckbox}
                numSelected={selected.length}
                rowCount={paginatedAlarms.length}
                onSelectAllClick={handleSelectAllClick}
                showActions={true}
                actionsLabel={t('common.actions')}
                getColumnLabel={getAlarmColumnLabel}
              />
              <DataTableBody
                data={paginatedAlarms}
                columns={alarmColumns}
                showCheckbox={showCheckbox}
                selected={selected}
                onRowClick={handleRowClick}
                onCheckboxClick={handleCheckboxClick}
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
          {selectedAlarmForMenu && (
            <MenuItem onClick={handleOpenDashboardDialog}>
              <ListItemIcon>
                <DashboardIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('pages.customerAlarms.goToDevice')} />
            </MenuItem>
          )}
        </Menu>

        {/* List of dashboards that contain the selected alarm's device */}
        <BaseDetailsModal
          open={dashboardDialogOpen}
          onClose={handleCloseDashboardDialog}
          title={t('pages.customerAlarms.selectDashboard')}
          maxWidth="sm"
          fullWidth
          autoHeight
          loading={customerDashboardsLoading}
          actions={<Button onClick={handleCloseDashboardDialog}>{t('common.close')}</Button>}
        >
          {!customerDashboardsLoading && !customerDashboardsError && customerDashboards.length === 0 && (
            <Typography color="text.secondary">{t('pages.dashboards.noDashboardsFound')}</Typography>
          )}

          {!customerDashboardsLoading && !customerDashboardsError && customerDashboards.length > 0 && (
            <List disablePadding>
              {customerDashboards.map((dashboard) => (
                <React.Fragment key={dashboard.id}>
                  <ListItemButton onClick={() => handleDashboardSelect(dashboard.id)}>
                    <ListItemText
                      primary={dashboard.title || t('pages.customerAlarms.untitledDashboard')}
                      secondary={dashboard.description || undefined}
                    />
                  </ListItemButton>
                </React.Fragment>
              ))}
            </List>
          )}
        </BaseDetailsModal>

        <AlarmDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          alarm={selectedAlarm}
        />
      </Box>
    </ErrorBoundary>
  );
};