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
  ButtonGroup,
  Chip,
  Collapse,
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { 
  Visibility as VisibilityIcon, 
  DateRange as DateRangeIcon, 
  Clear as ClearIcon, 
  Check as CheckIcon 
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import dayjs, { Dayjs } from 'dayjs';
import { useGetDeviceCommandsQuery, useGetDeviceByIdQuery } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DeviceCommandDetailsModal } from '../components/deviceCommands/DeviceCommandDetailsModal';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  deviceCommandColumns,
  createDeviceCommandCellRenderer,
} from '../components/common/DataTable';
import type { DeviceCommand } from '../types/deviceCommand';

// Date range presets
const DATE_RANGE_PRESETS = {
  last24Hours: () => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  },
  last7Days: () => {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { start, end };
  },
  last30Days: () => {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { start, end };
  },
};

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
  const [dateRange, setDateRange] = useState(() => DATE_RANGE_PRESETS.last24Hours());
  const [selectedPreset, setSelectedPreset] = useState<string>('last24Hours');
  const [showCustomRange, setShowCustomRange] = useState<boolean>(false);
  
  // Add state for pending custom range changes using dayjs
  const [pendingCustomRange, setPendingCustomRange] = useState<{ start: Dayjs; end: Dayjs } | null>(null);

  // Reset pagination when date range changes
  useEffect(() => {
    setPage(0);
  }, [dateRange]);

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

  // Extract device commands and pagination info from API response
  const deviceCommands = useMemo(() => deviceCommandsData?.deviceCommands || [], [deviceCommandsData?.deviceCommands]);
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

  const handleDateRangePreset = useCallback((preset: string) => {
    setSelectedPreset(preset);
    setShowCustomRange(false);
    setPendingCustomRange(null); // Clear any pending changes
    if (preset in DATE_RANGE_PRESETS) {
      const newRange = DATE_RANGE_PRESETS[preset as keyof typeof DATE_RANGE_PRESETS]();
      setDateRange(newRange);
    }
  }, []);

  const handleCustomRangeToggle = useCallback(() => {
    setShowCustomRange(true);
    setSelectedPreset('');
    // Initialize pending range with current applied range (convert Date to Dayjs)
    setPendingCustomRange({
      start: dayjs(dateRange.start),
      end: dayjs(dateRange.end)
    });
  }, [dateRange]);

  const handleClearCustomRange = useCallback(() => {
    setShowCustomRange(false);
    setPendingCustomRange(null); // Clear any pending changes
    // Reset to last 24 hours default
    setSelectedPreset('last24Hours');
    const defaultRange = DATE_RANGE_PRESETS.last24Hours();
    setDateRange(defaultRange);
  }, []);

  const handleStartDateChange = useCallback((newDate: Dayjs | null) => {
    if (newDate && newDate.isValid()) {
      setPendingCustomRange(prev => {
        const currentEnd = prev ? prev.end : dayjs(dateRange.end);
        // If new start date is after end date, adjust end date to be same as start date
        const adjustedEnd = newDate.isAfter(currentEnd) ? newDate : currentEnd;
        return { start: newDate, end: adjustedEnd };
      });
      setSelectedPreset('');
      setShowCustomRange(true);
    }
  }, [dateRange.end]);

  const handleEndDateChange = useCallback((newDate: Dayjs | null) => {
    if (newDate && newDate.isValid()) {
      setPendingCustomRange(prev => {
        const currentStart = prev ? prev.start : dayjs(dateRange.start);
        // If new end date is before start date, adjust start date to be same as end date
        const adjustedStart = newDate.isBefore(currentStart) ? newDate : currentStart;
        return { start: adjustedStart, end: newDate };
      });
      setSelectedPreset('');
      setShowCustomRange(true);
    }
  }, [dateRange.start]);

  const handleApplyCustomRange = useCallback(() => {
    if (pendingCustomRange) {
      setDateRange({
        start: pendingCustomRange.start.toDate(),
        end: pendingCustomRange.end.toDate()
      });
      setPendingCustomRange(null);
    }
  }, [pendingCustomRange]);

  // Check if there are pending changes
  const hasPendingChanges = useMemo(() => {
    if (!pendingCustomRange) return false;
    return pendingCustomRange.start.toDate().getTime() !== dateRange.start.getTime() || 
           pendingCustomRange.end.toDate().getTime() !== dateRange.end.getTime();
  }, [pendingCustomRange, dateRange]);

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

  // Get display range for inputs (pending if available, otherwise current)
  const displayRange = useMemo(() => {
    if (pendingCustomRange) {
      return pendingCustomRange;
    }
    return {
      start: dayjs(dateRange.start),
      end: dayjs(dateRange.end)
    };
  }, [pendingCustomRange, dateRange]);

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
          <Paper sx={{ p: 3, mb: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              {t('pages.deviceCommands.dateRange')}
            </Typography>
            
            {/* Date Range Presets */}
            <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <ButtonGroup variant="outlined" size="small">
                <Button
                  variant={selectedPreset === 'last24Hours' ? 'contained' : 'outlined'}
                  onClick={() => handleDateRangePreset('last24Hours')}
                >
                  {t('pages.deviceCommands.last24Hours')}
                </Button>
                <Button
                  variant={selectedPreset === 'last7Days' ? 'contained' : 'outlined'}
                  onClick={() => handleDateRangePreset('last7Days')}
                >
                  {t('pages.deviceCommands.last7Days')}
                </Button>
                <Button
                  variant={selectedPreset === 'last30Days' ? 'contained' : 'outlined'}
                  onClick={() => handleDateRangePreset('last30Days')}
                >
                  {t('pages.deviceCommands.last30Days')}
                </Button>
              </ButtonGroup>
              
              {/* Custom Range Button - only show when a preset is selected */}
              {selectedPreset && !showCustomRange && (
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleCustomRangeToggle}
                  startIcon={<DateRangeIcon />}
                  sx={{ 
                    borderStyle: 'dashed',
                    '&:hover': {
                      borderStyle: 'solid',
                    }
                  }}
                >
                  {t('pages.deviceCommands.customRange')}
                </Button>
              )}

              {/* Custom Range Active Indicator */}
              {showCustomRange && (
                <Chip 
                  label={t('pages.deviceCommands.customRangeActive')}
                  size="small"
                  color="primary"
                  variant="filled"
                  icon={<DateRangeIcon />}
                  onDelete={handleClearCustomRange}
                  deleteIcon={<ClearIcon />}
                  sx={{ p: 2 }}
                />
              )}
            </Box>

            {/* Custom Date Range Inputs - only show when in custom mode */}
            <Collapse in={showCustomRange} timeout={300}>
              <Box 
                sx={{ 
                  p: 2,
                  mt: 2,
                  bgcolor: 'action.hover',
                  borderRadius: 1,
                  border: '1px dashed',
                  borderColor: 'primary.main'
                }}
              >
                <Box
                  sx={{ 
                    display: 'grid', 
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr) auto' }, 
                    gap: 2,
                    alignItems: 'end',
                  }}
                >
                  <DateTimePicker
                    label={t('pages.deviceCommands.startDate')}
                    value={displayRange.start}
                    onChange={handleStartDateChange}
                    maxDateTime={displayRange.end}
                    slotProps={{
                      textField: {
                        size: 'small',
                        fullWidth: true
                      }
                    }}
                  />
                  <DateTimePicker
                    label={t('pages.deviceCommands.endDate')}
                    value={displayRange.end}
                    onChange={handleEndDateChange}
                    minDateTime={displayRange.start}
                    slotProps={{
                      textField: {
                        size: 'small',
                        fullWidth: true
                      }
                    }}
                  />
                  
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleApplyCustomRange}
                    disabled={!hasPendingChanges}
                    sx={{ 
                      minWidth: 'auto',
                      height: '40px', // Match TextField small size height
                      px: 1.5,
                      gridColumn: { xs: '1 / -1', sm: 'auto' },
                      justifySelf: { xs: 'center', sm: 'start' }
                    }}
                  >
                    <CheckIcon fontSize="small" />
                  </Button>
                </Box>
              </Box>
            </Collapse>
          </Paper>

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