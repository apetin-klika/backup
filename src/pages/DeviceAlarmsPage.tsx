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
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  Dashboard as DashboardIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useGetEntityAlarmsQuery,
  useGetDeviceByIdQuery,
  useGetDevicesForDropdownQuery,
  useAcknowledgeAlarmMutation,
  useClearAlarmMutation,
  useBatchAlarmActionMutation,
  useGetDeviceDashboardsQuery,
} from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { MultiSelectFilter } from '../components/common/MultiSelectFilter';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { AlarmDetailsModal } from '../components/alarms/AlarmDetailsModal';
import { DashboardsListPreviewModal } from '../components/dashboards/DashboardsListPreviewModal';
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
import type { Alarm, AlarmSeverity, AlarmStatus, BatchAlarmAction } from '../types/alarm';
import { getOriginatorDeviceMap } from '../utils/mappers';
import { createAlarmToolbarActions } from '../utils/alarmToolbarActions';

// Severity options
const SEVERITY_OPTIONS: AlarmSeverity[] = ['CRITICAL', 'MAJOR', 'MINOR', 'WARNING'];

// Status options
const STATUS_OPTIONS: AlarmStatus[] = ['ANY', 'ACTIVE', 'CLEARED', 'ACK', 'UNACK'];

export const DeviceAlarmsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { deviceId } = useParams<{ deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { showSuccess, showError } = useNotification();

  // Fetch device information for breadcrumb
  const { data: device } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const [selectedAlarm, setSelectedAlarm] = useState<Alarm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dashboardDialogOpen, setDashboardDialogOpen] = useState(false);
  const [selectedAlarmForDashboard, setSelectedAlarmForDashboard] = useState<Alarm | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('deviceAlarmsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selected, setSelected] = useState<readonly string[]>([]);
  
  // Filter state
  const [severityFilter, setSeverityFilter] = useState<AlarmSeverity[]>([]);
  const [statusFilter, setStatusFilter] = useState<AlarmStatus[]>([]);
  
  // Date range state (null = "All Time", no filtering)
  const [dateRange, setDateRange] = useState<DateRange | null>(null);

  // Mutations
  const [acknowledgeAlarm] = useAcknowledgeAlarmMutation();
  const [clearAlarm] = useClearAlarmMutation();
  const [batchAlarmAction] = useBatchAlarmActionMutation();
  
  // Set up breadcrumb for device
  useEffect(() => {
    if (device && deviceId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: deviceId,
        name: device.name,
        type: 'device',
      });
    }

    return () => {
      if (deviceId && breadcrumbContext) {
        breadcrumbContext.removeEntity(deviceId);
      }
    };
  }, [device?.name, deviceId]);

  const {
    data: alarmsData,
    error: alarmsError,
    isLoading: alarmsLoading,
  } = useGetEntityAlarmsQuery({
    entityType: 'DEVICE',
    entityId: deviceId!,
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    severityList: severityFilter.length > 0 ? severityFilter : undefined,
    statusList: statusFilter.length > 0 ? statusFilter : undefined,
    startDate: dateRange?.start.toISOString(),
    endDate: dateRange?.end.toISOString(),
  }, {
    skip: !deviceId, // Skip query if deviceId is not available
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
    data: deviceDashboards,
    isFetching: deviceDashboardsLoading,
    isError: deviceDashboardsError,
  } = useGetDeviceDashboardsQuery(
    selectedAlarmForDashboard?.originatorId ?? '',
    {
      skip: !dashboardDialogOpen || !selectedAlarmForDashboard?.originatorId,
    },
  );

  const originatorDeviceMap = useMemo(() => {
    return getOriginatorDeviceMap(allDevices, originatorIds);
  }, [allDevices, originatorIds]);

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedAlarms = alarms;

  // Reset pagination when filters change
  useEffect(() => {
    setPage(0);
  }, [severityFilter, statusFilter, dateRange]);

  useEffect(() => {
    if (dashboardDialogOpen && !deviceDashboardsLoading && deviceDashboardsError) {
      showError(t('pages.deviceAlarms.dashboardLoadError'));
    }
  }, [dashboardDialogOpen, deviceDashboardsLoading, deviceDashboardsError, showError, t]);

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('deviceAlarmsPage-rowsPerPage', newRowsPerPage.toString());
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
        showSuccess(t('pages.deviceAlarms.acknowledgeSuccess'));
      } catch {
        showError(t('pages.deviceAlarms.acknowledgeError'));
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, acknowledgeAlarm, showSuccess, showError, t, handleRowMenuClose]);

  const handleClearAlarm = useCallback(async () => {
    if (selectedRowId) {
      try {
        await clearAlarm(selectedRowId).unwrap();
        showSuccess(t('pages.deviceAlarms.clearSuccess'));
      } catch {
        showError(t('pages.deviceAlarms.clearError'));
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
          showSuccess(t('pages.deviceAlarms.acknowledgeSuccess'));
        } else if (action === 'CLEAR') {
          showSuccess(t('pages.deviceAlarms.clearSuccess'));
        } else if (action === 'CLEAR_AND_ACKNOWLEDGE') {
          showSuccess(t('pages.deviceAlarms.clearAndAcknowledgeSuccess'));
        }

        setSelected([]);
      } catch {
        if (action === 'ACKNOWLEDGE') {
          showError(t('pages.deviceAlarms.acknowledgeError'));
        } else if (action === 'CLEAR') {
          showError(t('pages.deviceAlarms.clearError'));
        } else if (action === 'CLEAR_AND_ACKNOWLEDGE') {
          showError(t('pages.deviceAlarms.clearAndAcknowledgeError'));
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
  }, []);

  const handleClearFilters = useCallback(() => {
    setSeverityFilter([]);
    setStatusFilter([]);
    setSelected([]);
  }, []);

  const handleDateRangeChange = useCallback((newDateRange: DateRange | null) => {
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
      } catch {
        return t('common.unknown');
      }
    },
    [t],
  );

  // TODO feature is temporary disabled until ITMR-571 is ready
  // const showCheckbox = true;
  const showCheckbox = false;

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
      translationPrefix: 'pages.deviceAlarms',
      onAcknowledge: handleBatchAcknowledge,
      onClear: handleBatchClear,
      onClearAndAcknowledge: handleBatchClearAndAcknowledge,
    });
  }, [selected.length, t, handleBatchAcknowledge, handleBatchClear, handleBatchClearAndAcknowledge]);
  

  // Get selected alarm from the list for menu actions
  const selectedAlarmForMenu = selectedRowId ? alarms.find(a => a.id === selectedRowId) : null;
  const deviceDashboardList = deviceDashboards ?? [];

  // If deviceId is not available, show error
  if (!deviceId) {
    return (
      <ErrorBoundary>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500, color: 'error.main' }}>
            {t('pages.deviceAlarms.invalidDevice')}
          </Typography>
        </Box>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.deviceAlarms.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.deviceAlarms.subtitle')}
        </Typography>

        {/* Date Range Filter */}
        <DateRangeFilter
          allowAllTime
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
          translationPrefix="pages.deviceAlarms"
        />

        {/* Filters */}
        <Paper sx={{ p: 3, mb: 2 }}>
          <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <FilterIcon />
            {t('pages.deviceAlarms.filters')}
          </Typography>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr) auto' }, gap: 2, alignItems: 'end' }}>
            <MultiSelectFilter
              label={t('pages.deviceAlarms.severity')}
              value={severityFilter}
              options={SEVERITY_OPTIONS}
              onChange={handleSeverityFilterChange as (value: string[]) => void}
            />

            <MultiSelectFilter
              label={t('pages.deviceAlarms.status')}
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={handleStatusFilterChange as (value: string[]) => void}
              getOptionLabel={(status) => t(`pages.deviceAlarms.statusOption.${status.toLowerCase()}`)}
            />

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
            onSearchChange={() => {}} // No search functionality for device alarms
            numSelected={selected.length}
            selectedLabel={t('pages.deviceAlarms.selected')}
            actions={toolbarActions}
            showAddButton={false} // No add button for alarms
            showDeleteButton={false}
            showSearch={false} // Hide search input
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
                errorText={t('pages.deviceAlarms.loadError')}
                noDataText={t('pages.deviceAlarms.noAlarmsFound')}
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
              <ListItemText primary={t('pages.deviceAlarms.acknowledge')} />
            </MenuItem>
          )}
          {selectedAlarmForMenu && !selectedAlarmForMenu.cleared && (
            <MenuItem onClick={handleClearAlarm}>
              <ListItemIcon>
                <ClearIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('pages.deviceAlarms.clearAlarm')} />
            </MenuItem>
          )}
          {selectedAlarmForMenu && (
            <MenuItem onClick={handleOpenDashboardDialog}>
              <ListItemIcon>
                <DashboardIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('pages.deviceAlarms.goToDevice')} />
            </MenuItem>
          )}
        </Menu>

        <DashboardsListPreviewModal
          open={dashboardDialogOpen}
          onClose={handleCloseDashboardDialog}
          title={t('pages.deviceAlarms.selectDashboard')}
          loading={deviceDashboardsLoading}
          isError={deviceDashboardsError}
          dashboards={deviceDashboardList}
          noDataText={t('pages.dashboards.noDashboardsFound')}
          untitledDashboardText={t('pages.deviceAlarms.untitledDashboard')}
          onSelectDashboard={handleDashboardSelect}
        />

        <AlarmDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          alarm={selectedAlarm}
        />
      </Box>
    </ErrorBoundary>
  );
};