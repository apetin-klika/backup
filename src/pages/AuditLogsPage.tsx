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
import { Visibility as VisibilityIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useGetAuditLogsQuery } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { AuditLogDetailsModal } from '../components/auditLogs/AuditLogDetailsModal';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DateRangeFilter, type DateRange } from '../components/common/DateRangeFilter';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  auditLogColumns,
  createAuditLogCellRenderer,
} from '../components/common/DataTable';
import type { AuditLog } from '../types/auditLog';

export const AuditLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLog | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('auditLogsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  
  // Date range state
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  });

  // Debounce search term to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset search when filters change to avoid confusion
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm]);

  const {
    data: auditLogsData,
    error: auditLogsError,
    isLoading: auditLogsLoading,
  } = useGetAuditLogsQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    startDate: dateRange.start.toISOString(),
    endDate: dateRange.end.toISOString(),
  });

  // Extract audit logs and pagination info from API response
  const auditLogs = useMemo(() => auditLogsData?.auditLogs || [], [auditLogsData?.auditLogs]);
  const totalElements = auditLogsData?.totalElements || 0;

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedAuditLogs = auditLogs;

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('auditLogsPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleAuditLogClick = useCallback((auditLog: AuditLog) => {
    setSelectedAuditLog(auditLog);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedAuditLog(null);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, auditLogId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(auditLogId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewAuditLog = useCallback(() => {
    if (selectedRowId) {
      const auditLog = auditLogs.find((al) => al.id === selectedRowId);
      if (auditLog) {
        handleAuditLogClick(auditLog);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, auditLogs, handleAuditLogClick, handleRowMenuClose]);

  const handleDateRangeChange = useCallback((newDateRange: DateRange) => {
    setDateRange(newDateRange);
    setPage(0); // Reset pagination when date range changes
  }, []);

  // #endregion Event handlers

  const formatTimestamp = useCallback(
    (timestamp: string) => {
      try {
        if (typeof timestamp === 'string') {
          return new Date(timestamp).toLocaleString();
        }
        // Handle legacy timestamp format with seconds field
        if (typeof timestamp === 'object' && timestamp !== null && 'seconds' in timestamp) {
          return new Date((timestamp as any).seconds * 1000).toLocaleString();
        }
        return t('common.unknown');
      } catch (error) {
        return t('common.unknown');
      }
    },
    [t],
  );

  const showCheckbox = false; // Audit logs are read-only, no selection needed

  const { getAuditLogColumnLabel } = useTableColumnLabels();
  const renderAuditLogCell = createAuditLogCellRenderer(formatTimestamp, t);

  return (
    <ErrorBoundary>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
            {t('pages.auditLogs.title')}
          </Typography>
          <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
            {t('pages.auditLogs.subtitle')}
          </Typography>

          {/* Date Range Filter */}
          <DateRangeFilter
            dateRange={dateRange}
            onDateRangeChange={handleDateRangeChange}
            translationPrefix="pages.auditLogs"
          />

          <Paper sx={{ width: '100%', mb: 2 }}>
            <DataTableToolbar
              searchPlaceholder={t('pages.auditLogs.searchAuditLogs')}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              numSelected={0}
              showAddButton={false} // No add button for audit logs
            />

            <TableContainer>
              <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
                <DataTableHead
                  columns={auditLogColumns}
                  showCheckbox={showCheckbox}
                  numSelected={0}
                  rowCount={paginatedAuditLogs.length}
                  showActions={true}
                  actionsLabel={t('common.actions')}
                  getColumnLabel={getAuditLogColumnLabel}
                />
                <DataTableBody
                  data={paginatedAuditLogs}
                  columns={auditLogColumns}
                  showCheckbox={showCheckbox}
                  selected={[]}
                  onRowMenuClick={handleRowMenuOpen}
                  getItemId={(item) => item.id}
                  renderCell={renderAuditLogCell}
                  showActions={true}
                  isLoading={auditLogsLoading}
                  isError={!!auditLogsError}
                  loadingText={t('common.loading')}
                  errorText={t('pages.auditLogs.loadError')}
                  noDataText={t('pages.auditLogs.noAuditLogsFound')}
                  totalColumns={auditLogColumns.length + (showCheckbox ? 1 : 0) + 1} // +1 for actions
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
            <MenuItem onClick={handleViewAuditLog}>
              <ListItemIcon>
                <VisibilityIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('common.viewDetails')} />
            </MenuItem>
          </Menu>

          <AuditLogDetailsModal
            open={modalOpen}
            onClose={handleModalClose}
            auditLog={selectedAuditLog}
          />
        </Box>
      </LocalizationProvider>
    </ErrorBoundary>
  );
};