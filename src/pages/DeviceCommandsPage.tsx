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
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { 
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { useGetDeviceCommandsQuery, useGetDeviceByIdQuery } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DeviceCommandDetailsModal } from '../components/deviceCommands/DeviceCommandDetailsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { DateRangeFilter, type DateRange } from '../components/common/DateRangeFilter';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  deviceCommandColumns,
  createDeviceCommandCellRenderer,
} from '../components/common/DataTable';
import type { DeviceCommand } from '../types/deviceCommand';

export const DeviceCommandsPage: React.FC = () => {
  const { t } = useTranslation();
  const { deviceId } = useParams<{ deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  
  // Fetch device information for breadcrumb
  const { data: device } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const [selectedDeviceCommand, setSelectedDeviceCommand] = useState<DeviceCommand | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('deviceCommandsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  
  // Date range state
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  });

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
    data: deviceCommandsData,
    error: deviceCommandsError,
    isLoading: deviceCommandsLoading,
  } = useGetDeviceCommandsQuery({
    deviceId: deviceId!,
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    startDate: dateRange.start.toISOString(),
    endDate: dateRange.end.toISOString(),
  }, {
    skip: !deviceId, // Skip query if deviceId is not available
  });

  // Extract device commands and sort newest first
  const deviceCommands = useMemo(() => {
    const data = deviceCommandsData?.deviceCommands || [];
    return [...data].sort((a, b) => new Date(b.createdTime).getTime() - new Date(a.createdTime).getTime());
  }, [deviceCommandsData?.deviceCommands]);
  const totalElements = deviceCommandsData?.totalElements || 0;

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedDeviceCommands = deviceCommands;

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('deviceCommandsPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleDeviceCommandClick = useCallback((deviceCommand: DeviceCommand) => {
    setSelectedDeviceCommand(deviceCommand);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedDeviceCommand(null);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, deviceCommandId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(deviceCommandId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewDeviceCommand = useCallback(() => {
    if (selectedRowId) {
      const deviceCommand = deviceCommands.find((dc) => dc.id === selectedRowId);
      if (deviceCommand) {
        handleDeviceCommandClick(deviceCommand);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, deviceCommands, handleDeviceCommandClick, handleRowMenuClose]);

  const handleDateRangeChange = useCallback((newDateRange: DateRange) => {
    setDateRange(newDateRange);
    setPage(0); // Reset pagination when date range changes
  }, []);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, deviceCommand: DeviceCommand) => {
      handleDeviceCommandClick(deviceCommand);
    },
    [handleDeviceCommandClick],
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

  const showCheckbox = false; // Device commands are read-only, no selection needed

  const { getDeviceCommandColumnLabel } = useTableColumnLabels();
  const renderDeviceCommandCell = createDeviceCommandCellRenderer(formatTimestamp, t);

  // If deviceId is not available, show error
  if (!deviceId) {
    return (
      <ErrorBoundary>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500, color: 'error.main' }}>
            {t('pages.deviceCommands.invalidDevice')}
          </Typography>
        </Box>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
            {t('pages.deviceCommands.title')}
          </Typography>
          <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
            {t('pages.deviceCommands.subtitle')}
          </Typography>

          {/* Date Range Filter */}
          <DateRangeFilter
            dateRange={dateRange}
            onDateRangeChange={handleDateRangeChange}
            translationPrefix="pages.deviceCommands"
          />

          <Paper sx={{ width: '100%', mb: 2 }}>
            <DataTableToolbar
              searchPlaceholder=""
              searchTerm=""
              onSearchChange={() => {}} // No search functionality for device commands
              numSelected={0}
              showAddButton={false} // No add button for device commands
              showSearch={false} // Not implemented on the backend
            />

            <TableContainer>
              <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
                <DataTableHead
                  columns={deviceCommandColumns}
                  showCheckbox={showCheckbox}
                  numSelected={0}
                  rowCount={paginatedDeviceCommands.length}
                  showActions={true}
                  actionsLabel={t('common.actions')}
                  getColumnLabel={getDeviceCommandColumnLabel}
                />
                <DataTableBody
                  data={paginatedDeviceCommands}
                  columns={deviceCommandColumns}
                  showCheckbox={showCheckbox}
                  selected={[]}
                  onRowClick={handleRowClick}
                  onRowMenuClick={handleRowMenuOpen}
                  getItemId={(item) => item.id}
                  renderCell={renderDeviceCommandCell}
                  showActions={true}
                  isLoading={deviceCommandsLoading}
                  isError={!!deviceCommandsError}
                  loadingText={t('common.loading')}
                  errorText={t('pages.deviceCommands.loadError')}
                  noDataText={t('pages.deviceCommands.noDeviceCommandsFound')}
                  totalColumns={deviceCommandColumns.length + (showCheckbox ? 1 : 0) + 1} // +1 for actions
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
            <MenuItem onClick={handleViewDeviceCommand}>
              <ListItemIcon>
                <VisibilityIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('common.viewDetails')} />
            </MenuItem>
          </Menu>

          <DeviceCommandDetailsModal
            open={modalOpen}
            onClose={handleModalClose}
            deviceCommand={selectedDeviceCommand}
          />
        </Box>
      </LocalizationProvider>
    </ErrorBoundary>
  );
};