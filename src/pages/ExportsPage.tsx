import React, { useState, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  Container,
  TableContainer,
  Table,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Refresh as RefreshIcon } from '@mui/icons-material';
import { ErrorBoundary } from '../components/common';
import { useGetExportJobsQuery } from '../store/api';
import type { ExportJob } from '../store/api';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  DataTablePagination,
  exportJobColumns,
  createExportJobCellRenderer,
  useTableColumnLabels,
} from '../components/common/DataTable';

export const ExportsPage: React.FC = () => {
  const { t } = useTranslation();
  const { getExportJobColumnLabel } = useTableColumnLabels();
  
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('exportsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });

  // Fetch export jobs
  const {
    data: exportJobsData,
    isLoading: exportJobsLoading,
    error: exportJobsError,
    refetch: refetchExportJobs,
  } = useGetExportJobsQuery({ limit: 100 }); // Fetch all jobs (max 100)

  // Extract export jobs from API response
  const exportJobs = exportJobsData?.data || [];
  // Use actual data length for client-side pagination since backend doesn't return totalElements
  const totalElements = exportJobs.length;

  // Format timestamp for display
  const formatTimestamp = useCallback((timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  }, []);

  // Format ISO date string for display
  const formatISODate = useCallback((isoDate: string) => {
    const date = new Date(isoDate);
    return date.toLocaleString();
  }, []);

  // Handle download
  const handleDownload = useCallback((exportJob: ExportJob) => {
    if (exportJob.signedUrl) {
      window.open(exportJob.signedUrl, '_blank');
    }
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(() => {
    refetchExportJobs();
  }, [refetchExportJobs]);

  // Pagination
  const paginatedExportJobs = useMemo(() => {
    const start = page * rowsPerPage;
    const end = start + rowsPerPage;
    return exportJobs.slice(start, end);
  }, [exportJobs, page, rowsPerPage]);

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    localStorage.setItem('exportsPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  // Create cell renderer for export job table
  const renderExportJobCell = useMemo(
    () => createExportJobCellRenderer(formatTimestamp, formatISODate, handleDownload, t),
    [formatTimestamp, formatISODate, handleDownload, t],
  );

  return (
    <ErrorBoundary>
      <Container maxWidth="xl">
        <Box sx={{ py: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
                {t('pages.exports.title')}
              </Typography>
              <Typography variant="subtitle1" color="text.secondary">
                {t('pages.exports.subtitle')}
              </Typography>
            </Box>
          </Box>

          <Paper sx={{ width: '100%', mb: 2 }}>
            <DataTableToolbar
              searchPlaceholder={t('pages.exports.searchJobs')}
              searchTerm=""
              onSearchChange={() => {}}
              showSearch={false}
              showAddButton={false}
              actions={[
                {
                  id: 'refresh',
                  label: t('common.refresh'),
                  tooltip: t('pages.exports.refreshJobs'),
                  icon: <RefreshIcon />,
                  onClick: handleRefresh,
                  variant: 'outlined',
                },
              ]}
            />

            <TableContainer>
              <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
                <DataTableHead<ExportJob>
                  columns={exportJobColumns}
                  rowCount={paginatedExportJobs.length}
                  showCheckbox={false}
                  showActions={false}
                  getColumnLabel={getExportJobColumnLabel}
                />
                <DataTableBody<ExportJob>
                  data={paginatedExportJobs}
                  columns={exportJobColumns}
                  showCheckbox={false}
                  selected={[]}
                  getItemId={(job) => job.jobId}
                  renderCell={renderExportJobCell}
                  showActions={false}
                  isLoading={exportJobsLoading}
                  isError={!!exportJobsError}
                  loadingText={t('common.loading')}
                  errorText={t('pages.exports.loadError')}
                  noDataText={t('pages.exports.noJobsFound')}
                />
              </Table>
            </TableContainer>
            <DataTablePagination
              rowsPerPageOptions={[5, 10, 25, 50]}
              component="div"
              count={totalElements}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </Paper>
        </Box>
      </Container>
    </ErrorBoundary>
  );
};
