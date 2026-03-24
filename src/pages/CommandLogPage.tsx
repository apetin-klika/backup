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
  FilterList as FilterIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useGetCommandsQuery, useGetCustomersForDropdownQuery, useGetDevicesForDropdownQuery } from '../store/api';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DeviceCommandDetailsModal } from '../components/deviceCommands/DeviceCommandDetailsModal';
import { useRoleUtils } from '../hooks/useRole';
import { DateRangeFilter, type DateRange } from '../components/common/DateRangeFilter';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  commandLogColumns,
  createDeviceCommandCellRenderer,
  type ColumnDefinition,
} from '../components/common/DataTable';
import type { DeviceCommand } from '../types/deviceCommand';
import { getHumanReadableCommandString, getCommandIssuer } from '../types/deviceCommand';

export const CommandLogPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isTenantAdmin } = useRoleUtils();

  // Read customerId from query string for TENANT_ADMIN customer filter
  const queryCustomerId = searchParams.get('customerId') || '';

  const [selectedCommand, setSelectedCommand] = useState<DeviceCommand | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('commandLogPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');

  // Customer filter state (for TENANT_ADMIN)
  const [customerFilter, setCustomerFilter] = useState(queryCustomerId);

  // Sync customer filter from query string on mount
  useEffect(() => {
    if (queryCustomerId) {
      setCustomerFilter(queryCustomerId);
    }
  }, [queryCustomerId]);

  // Date range state
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  });

  // Fetch customers for dropdown (TENANT_ADMIN only)
  const { data: allCustomers } = useGetCustomersForDropdownQuery(undefined, {
    skip: !isTenantAdmin(),
  });

  // Customer filter options
  const filterCustomerOptions = useMemo(() => {
    return allCustomers || [];
  }, [allCustomers]);

  // Customer name map for the table column (TENANT_ADMIN only)
  const customerNameMap = useMemo(() => {
    const map = new Map<string, string>();
    if (allCustomers) {
      allCustomers.forEach((c) => map.set(c.id, c.title));
    }
    return map;
  }, [allCustomers]);

  // Fetch all devices for dropdown to get device names
  const { data: allDevices } = useGetDevicesForDropdownQuery();

  // Create device info maps
  const deviceNameMap = useMemo(() => {
    const map = new Map<string, string>();
    if (allDevices) {
      allDevices.forEach((d) => map.set(d.id, d.name));
    }
    return map;
  }, [allDevices]);

  const deviceLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    if (allDevices) {
      allDevices.forEach((d) => {
        if (d.label) map.set(d.id, d.label);
      });
    }
    return map;
  }, [allDevices]);

  const deviceTypeMap = useMemo(() => {
    const map = new Map<string, string>();
    if (allDevices) {
      allDevices.forEach((d) => {
        if (d.type) map.set(d.id, d.type);
      });
    }
    return map;
  }, [allDevices]);

  const {
    data: commandsData,
    error: commandsError,
    isLoading: commandsLoading,
  } = useGetCommandsQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    startDate: dateRange.start.toISOString(),
    endDate: dateRange.end.toISOString(),
    ...(isTenantAdmin() && customerFilter ? { customerId: customerFilter } : {}),
  });

  // Extract commands and sort newest first
  const commands = useMemo(() => {
    const data = commandsData?.deviceCommands || [];
    return [...data].sort((a, b) => new Date(b.createdTime).getTime() - new Date(a.createdTime).getTime());
  }, [commandsData?.deviceCommands]);
  const totalElements = commandsData?.totalElements || 0;

  // Client-side search filtering (customer filtering is now server-side)
  const filteredCommands = useMemo(() => {
    if (!searchTerm.trim()) return commands;
    const term = searchTerm.trim().toLowerCase();
    return commands.filter((cmd) => {
      const deviceName = deviceNameMap.get(cmd.deviceId) || '';
      const deviceLabel = deviceLabelMap.get(cmd.deviceId) || '';
      const deviceType = deviceTypeMap.get(cmd.deviceId) || '';
      const commandStrs = getHumanReadableCommandString(cmd.command, t);
      const issuer = getCommandIssuer(cmd) || '';
      return (
        deviceName.toLowerCase().includes(term) ||
        deviceLabel.toLowerCase().includes(term) ||
        deviceType.toLowerCase().includes(term) ||
        commandStrs.some((s) => s.toLowerCase().includes(term)) ||
        issuer.toLowerCase().includes(term)
      );
    });
  }, [commands, searchTerm, deviceNameMap, deviceLabelMap, deviceTypeMap, t]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(0);
  }, [dateRange, customerFilter, searchTerm]);

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    localStorage.setItem('commandLogPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleCommandClick = useCallback((command: DeviceCommand) => {
    setSelectedCommand(command);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedCommand(null);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, commandId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(commandId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewCommand = useCallback(() => {
    if (selectedRowId) {
      const command = filteredCommands.find((c) => c.id === selectedRowId);
      if (command) {
        handleCommandClick(command);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, filteredCommands, handleCommandClick, handleRowMenuClose]);

  const handleDateRangeChange = useCallback((newDateRange: DateRange) => {
    setDateRange(newDateRange);
  }, []);

  const handleCustomerFilterChange = useCallback((value: string) => {
    setCustomerFilter(value);
    if (value) {
      setSearchParams({ customerId: value });
    } else {
      setSearchParams({});
    }
  }, [setSearchParams]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setPage(0);
  }, []);

  const handleClearAllFilters = useCallback(() => {
    setCustomerFilter('');
    setSearchParams({});
  }, [setSearchParams]);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, command: DeviceCommand) => {
      handleCommandClick(command);
    },
    [handleCommandClick],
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

  const showCheckbox = false;

  // Extend columns with customerName for TENANT_ADMIN
  const columns = useMemo(() => {
    if (!isTenantAdmin()) return commandLogColumns;
    return [
      ...commandLogColumns,
      { id: 'customerName' as keyof DeviceCommand, numeric: false, disablePadding: false },
    ];
  }, [isTenantAdmin]);

  const { getCommandLogColumnLabel } = useTableColumnLabels();

  // Wrap column label getter to handle the extra customerName column
  const getColumnLabel = useCallback(
    (columnId: string): string => {
      return getCommandLogColumnLabel(columnId);
    },
    [getCommandLogColumnLabel],
  );

  const baseRenderCell = createDeviceCommandCellRenderer(formatTimestamp, t);

  // Wrap cell renderer to handle the extra deviceName and customerName columns
  const renderCommandCell = useCallback(
    (item: DeviceCommand, column: ColumnDefinition<DeviceCommand>): React.ReactNode => {
      if (column.id === ('deviceName' as keyof DeviceCommand)) {
        return deviceNameMap.get(item.deviceId) || item.deviceId;
      }
      if (column.id === ('deviceLabel' as keyof DeviceCommand)) {
        return deviceLabelMap.get(item.deviceId) || '—';
      }
      if (column.id === ('deviceType' as keyof DeviceCommand)) {
        return deviceTypeMap.get(item.deviceId) || '—';
      }
      if (column.id === ('customerName' as keyof DeviceCommand)) {
        return customerNameMap.get(item.customerId) || t('common.unknown');
      }
      return baseRenderCell(item, column);
    },
    [baseRenderCell, deviceNameMap, deviceLabelMap, deviceTypeMap, customerNameMap, t],
  );

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.commandLog.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.commandLog.subtitle')}
        </Typography>

        {/* Date Range Filter */}
        <DateRangeFilter
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
          translationPrefix="pages.commandLog"
        />

        {/* Customer Filter (TENANT_ADMIN only) */}
        {isTenantAdmin() && (
          <Paper sx={{ p: 3, mb: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <FilterIcon />
              {t('pages.commandLog.filters')}
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr auto' }, gap: 2, alignItems: 'end' }}>
              <SearchableSelect
                options={filterCustomerOptions.map(c => ({ id: c.id, label: c.title }))}
                value={customerFilter ? (filterCustomerOptions.find(c => c.id === customerFilter) ? { id: customerFilter, label: filterCustomerOptions.find(c => c.id === customerFilter)!.title } : null) : null}
                onChange={(newValue) => handleCustomerFilterChange(newValue?.id || '')}
                label={t('common.filterByCustomer')}
                placeholder={t('common.allCustomers')}
                variant="compact"
              />
              <Button
                variant="outlined"
                onClick={handleClearAllFilters}
                disabled={customerFilter === ''}
                sx={{ height: '40px' }}
              >
                {t('common.clearFilters')}
              </Button>
            </Box>
          </Paper>
        )}

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.commandLog.searchCommands')}
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            numSelected={0}
            showAddButton={false}
            showSearch={true}
          />

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={columns}
                showCheckbox={showCheckbox}
                numSelected={0}
                rowCount={filteredCommands.length}
                showActions={true}
                actionsLabel={t('common.actions')}
                getColumnLabel={getColumnLabel}
              />
              <DataTableBody
                data={filteredCommands}
                columns={columns}
                showCheckbox={showCheckbox}
                selected={[]}
                onRowClick={handleRowClick}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(item) => item.id}
                renderCell={renderCommandCell}
                showActions={true}
                isLoading={commandsLoading}
                isError={!!commandsError}
                loadingText={t('common.loading')}
                errorText={t('pages.commandLog.loadError')}
                noDataText={t('pages.commandLog.noCommandsFound')}
                totalColumns={columns.length + (showCheckbox ? 1 : 0) + 1}
              />
            </Table>
          </TableContainer>
          <DataTablePagination
            rowsPerPageOptions={[5, 10, 25, 50, 100]}
            component="div"
            count={searchTerm.trim() ? filteredCommands.length : totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          <MenuItem onClick={handleViewCommand}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('common.viewDetails')} />
          </MenuItem>
        </Menu>

        <DeviceCommandDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          deviceCommand={selectedCommand}
        />
      </Box>
    </ErrorBoundary>
  );
};
